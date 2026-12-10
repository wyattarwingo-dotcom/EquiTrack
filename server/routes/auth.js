import { Router } from 'express'
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import pool from '../db.js'
import { signToken, requireAuth } from '../middleware/auth.js'
import { sendResetCode, sendVerificationCode } from '../mailer.js'
import { isSchoolEmail, SCHOOL_EMAIL_MESSAGE } from '../emailDomain.js'

const router = Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE_MINUTES = 10     // how long a reset code stays valid
const MAX_ATTEMPTS = 5      // wrong guesses allowed per code
const RESEND_SECONDS = 60   // minimum gap between codes for one account

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, studentId: u.student_id, role: u.role,
})

// Sign-up is two steps so nobody can claim an email address they don't own:
//   1. /register         -> checks the form, stores it as a *pending* registration, emails a 6-digit code
//   2. /verify-email     -> the right code creates the real account and signs the user in
// Nothing goes into the users table until step 2 succeeds.
router.post('/register', async (req, res) => {
  const { name, email, password, studentId } = req.body
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' ||
      !name.trim() || !EMAIL_RE.test(email) || !password) {
    return res.status(400).json({ error: 'Name, a valid email and password are required.' })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  }
  // only school emails may sign up (existing accounts, like the seeded test ones, can still log in)
  if (!isSchoolEmail(email)) {
    return res.status(400).json({ error: SCHOOL_EMAIL_MESSAGE })
  }
  if (name.trim().length > 100) return res.status(400).json({ error: 'Name must be 100 characters or fewer.' })
  if (typeof studentId === 'string' && studentId.trim().length > 20) {
    return res.status(400).json({ error: 'Student ID must be 20 characters or fewer.' })
  }

  const cleanEmail = email.trim().toLowerCase()
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail])
  if (existing.length) return res.status(409).json({ error: 'That email is already registered.' })

  // tidy up old abandoned sign-ups
  await pool.query('DELETE FROM pending_registrations WHERE sent_at < DATE_SUB(NOW(), INTERVAL 1 DAY)')

  const [recent] = await pool.query(
    'SELECT id FROM pending_registrations WHERE email = ? AND sent_at > DATE_SUB(NOW(), INTERVAL ? SECOND) LIMIT 1',
    [cleanEmail, RESEND_SECONDS],
  )
  if (recent.length) {
    return res.status(429).json({ error: 'A code was just sent to that email. Please wait a minute and try again.' })
  }

  const code = String(crypto.randomInt(100000, 1000000)) // always 6 digits
  // one pending row per email: signing up again replaces the earlier attempt
  await pool.query(
    `INSERT INTO pending_registrations
       (email, name, student_id, password_hash, code_hash, expires_at, attempts, sent_at)
     VALUES (?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0, NOW())
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), student_id = VALUES(student_id), password_hash = VALUES(password_hash),
       code_hash = VALUES(code_hash), expires_at = VALUES(expires_at), attempts = 0, sent_at = VALUES(sent_at)`,
    [cleanEmail, name.trim(), studentId?.trim() || null, await bcrypt.hash(password, 10),
     await bcrypt.hash(code, 10), CODE_MINUTES],
  )
  await sendVerificationCode(cleanEmail, code, CODE_MINUTES)
  res.json({ needsVerification: true, email: cleanEmail })
})

// Step 2: check the code, then create the real account
router.post('/verify-email', async (req, res) => {
  const { email, code } = req.body
  if (typeof email !== 'string' || !/^\d{6}$/.test(String(code))) {
    return res.status(400).json({ error: 'Please enter the 6-digit code.' })
  }
  const cleanEmail = email.trim().toLowerCase()
  const expired = 'That code has expired. Please request a new one.'

  const [rows] = await pool.query(
    'SELECT * FROM pending_registrations WHERE email = ? AND expires_at > NOW()',
    [cleanEmail],
  )
  const pending = rows[0]
  if (!pending) return res.status(400).json({ error: expired })
  if (pending.attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many wrong attempts. Please request a new code.' })
  }

  if (!(await bcrypt.compare(String(code), pending.code_hash))) {
    await pool.query('UPDATE pending_registrations SET attempts = attempts + 1 WHERE id = ?', [pending.id])
    const left = MAX_ATTEMPTS - pending.attempts - 1
    return res.status(400).json({
      error: left > 0
        ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.`
        : 'Too many wrong attempts. Please request a new code.',
    })
  }

  const [taken] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail])
  if (taken.length) {
    await pool.query('DELETE FROM pending_registrations WHERE id = ?', [pending.id])
    return res.status(409).json({ error: 'That email is already registered.' })
  }

  const [result] = await pool.query(
    'INSERT INTO users (name, email, student_id, password_hash) VALUES (?, ?, ?, ?)',
    [pending.name, pending.email, pending.student_id, pending.password_hash],
  )
  await pool.query('DELETE FROM pending_registrations WHERE id = ?', [pending.id])
  const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId])
  res.status(201).json({ token: signToken(users[0]), user: publicUser(users[0]) })
})

// Sends a fresh code for a sign-up that is waiting for verification.
// Always answers "ok" so nobody can tell which emails have a sign-up in progress.
router.post('/resend-verification', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' })

  const [rows] = await pool.query(
    'SELECT id FROM pending_registrations WHERE email = ? AND sent_at < DATE_SUB(NOW(), INTERVAL ? SECOND)',
    [email, RESEND_SECONDS],
  )
  if (rows[0]) {
    const code = String(crypto.randomInt(100000, 1000000))
    await pool.query(
      `UPDATE pending_registrations
       SET code_hash = ?, expires_at = DATE_ADD(NOW(), INTERVAL ? MINUTE), attempts = 0, sent_at = NOW()
       WHERE id = ?`,
      [await bcrypt.hash(code, 10), CODE_MINUTES, rows[0].id],
    )
    await sendVerificationCode(email, code, CODE_MINUTES)
  }
  res.json({ ok: true })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Please enter your email and password.' })

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()])
  const user = rows[0]

  // no account yet, but a sign-up waiting for its code? (only revealed to someone who knows the password)
  if (!user) {
    const [pending] = await pool.query('SELECT password_hash FROM pending_registrations WHERE email = ?', [email.toLowerCase()])
    if (pending[0] && (await bcrypt.compare(password, pending[0].password_hash))) {
      return res.status(403).json({ error: 'Please verify your email first.', needsVerification: true })
    }
  }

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
