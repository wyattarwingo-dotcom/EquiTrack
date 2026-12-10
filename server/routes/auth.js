import { Router } from 'express'
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import pool from '../db.js'
import { signToken, requireAuth } from '../middleware/auth.js'
import { sendResetCode } from '../mailer.js'
import { isSchoolEmail, SCHOOL_EMAIL_MESSAGE } from '../emailDomain.js'

const router = Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE_MINUTES = 10     // how long a reset code stays valid
const MAX_ATTEMPTS = 5      // wrong guesses allowed per code
const RESEND_SECONDS = 60   // minimum gap between codes for one account

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, studentId: u.student_id, role: u.role,
})

router.post('/register', async (req, res) => {
  const { name, email, password, studentId } = req.body
  if (!name?.trim() || !EMAIL_RE.test(email ?? '') || !password) {
    return res.status(400).json({ error: 'Name, a valid email and password are required.' })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  }
  // only school emails may sign up (existing accounts, like the seeded test ones, can still log in)
  if (!isSchoolEmail(email)) {
    return res.status(400).json({ error: SCHOOL_EMAIL_MESSAGE })
  }

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()])
  if (existing.length) return res.status(409).json({ error: 'That email is already registered.' })

  const hash = await bcrypt.hash(password, 10)
  const [result] = await pool.query(
    'INSERT INTO users (name, email, student_id, password_hash) VALUES (?, ?, ?, ?)',
    [name.trim(), email.toLowerCase(), studentId?.trim() || null, hash],
  )
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId])
  res.status(201).json({ token: signToken(rows[0]), user: publicUser(rows[0]) })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Please enter your email and password.' })

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()])
  const user = rows[0]
  // same message for both cases so attackers can't tell which emails exist
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }
  res.json({ token: signToken(user), user: publicUser(user) })
})

router.get('/me', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id])
  if (!rows[0]) return res.status(401).json({ error: 'Account no longer exists.' })
  res.json({ user: publicUser(rows[0]) })
})

/* ---------------- Forgot password ---------------- */

// An error we want to show the user (as opposed to a real crash)
class ResetError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function handleResetError(res, err) {
  if (err instanceof ResetError) return res.status(err.status).json({ error: err.message })
  throw err // unexpected: the global error handler in index.js deals with it
}

// Checks the email + 6-digit code. Returns the user and reset row, or throws a ResetError.
async function findValidReset(email, code) {
  if (typeof email !== 'string' || !/^\d{6}$/.test(String(code))) {
    throw new ResetError(400, 'Please enter the 6-digit code.')
  }
  const expired = new ResetError(400, 'That code has expired. Please request a new one.')

  const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()])
  const user = users[0]
  if (!user || !user.password_hash) throw expired

  const [rows] = await pool.query(
    'SELECT * FROM password_resets WHERE user_id = ? AND used = 0 AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
    [user.id],
  )
  const reset = rows[0]
  if (!reset) throw expired
  if (reset.attempts >= MAX_ATTEMPTS) {
    throw new ResetError(429, 'Too many wrong attempts. Please request a new code.')
  }

  if (!(await bcrypt.compare(String(code), reset.code_hash))) {
    await pool.query('UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?', [reset.id])
    const left = MAX_ATTEMPTS - reset.attempts - 1
    throw new ResetError(400, left > 0
      ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.`
      : 'Too many wrong attempts. Please request a new code.')
  }
  return { user, reset }
}

// Step 1: send a code. Always answers "ok" so nobody can tell which emails are registered.
router.post('/forgot', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' })

  const [users] = await pool.query('SELECT id, password_hash FROM users WHERE email = ?', [email])
  const user = users[0]
  // Only accounts that actually have a password get a code.
  // We still answer "ok" either way so nobody can tell which emails are registered.
  if (user && user.password_hash) {
    const [recent] = await pool.query(
      'SELECT id FROM password_resets WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL ? SECOND) LIMIT 1',
      [user.id, RESEND_SECONDS],
    )
    if (!recent.length) {
      const code = String(crypto.randomInt(100000, 1000000)) // always 6 digits
      await pool.query('DELETE FROM password_resets WHERE user_id = ?', [user.id]) // old codes stop working
      await pool.query(
        'INSERT INTO password_resets (user_id, code_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))',
        [user.id, await bcrypt.hash(code, 10), CODE_MINUTES],
      )
      await sendResetCode(email, code, CODE_MINUTES)
    }
  }
  res.json({ ok: true })
})

// Step 2: check the code (lets the page give instant feedback)
router.post('/verify-code', async (req, res) => {
  try {
    await findValidReset(req.body.email, req.body.code)
    res.json({ ok: true })
  } catch (err) {
    handleResetError(res, err)
  }
})

// Step 3: set the new password (re-checks the code, then uses it up)
router.post('/reset-password', async (req, res) => {
  const { email, code, password } = req.body
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  }
  try {
    const { user, reset } = await findValidReset(email, code)
    if (await bcrypt.compare(password, user.password_hash)) {
      throw new ResetError(400, 'New password must be different from your old password.')
    }
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(password, 10), user.id])
    await pool.query('UPDATE password_resets SET used = 1 WHERE id = ?', [reset.id])
    res.json({ ok: true })
  } catch (err) {
    handleResetError(res, err)
  }
})

export default router
