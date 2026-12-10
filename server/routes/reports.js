import { Router } from 'express'
import pool from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { handleImageUpload, removeUploadedFile } from '../uploads.js'

const router = Router()

const STATUSES = ['Pending', 'In Progress', 'Resolved']

const SELECT = `
  SELECT r.id, r.title, r.problem, r.building, r.room, r.status, r.image_url AS image,
         r.created_at AS date, r.user_id AS userId,
         CONCAT(u.name, IFNULL(CONCAT(' (', u.student_id, ')'), '')) AS reportedBy
  FROM reports r JOIN users u ON u.id = r.user_id`

// Anyone can browse
router.get('/', async (_req, res) => {
  const [rows] = await pool.query(`${SELECT} ORDER BY r.created_at DESC`)
  res.json(rows)
})

// Logged-in users can submit (multipart form, optional "image" file)
router.post('/', requireAuth, handleImageUpload, async (req, res) => {
  const { title, problem, building, room } = req.body
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null

  // if validation fails, don't leave the already-saved file behind
  const reject = (message) => {
    removeUploadedFile(imageUrl)
    return res.status(400).json({ error: message })
  }
  if (!title?.trim() || !problem?.trim() || !room?.trim()) {
    return reject('Title, problem and room are required.')
  }
  // a building from the list, or the text a student typed under "Others…"
  const location = building?.trim()
  if (!location) return reject('Please choose a building or type where you found the equipment.')
  if (location.length > 60) return reject('Location must be 60 characters or fewer.')

  const [result] = await pool.query(
    'INSERT INTO reports (user_id, title, problem, building, room, image_url) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, title.trim(), problem.trim(), location, room.trim(), imageUrl],
  )
  const [rows] = await pool.query(`${SELECT} WHERE r.id = ?`, [result.insertId])
  res.status(201).json(rows[0])
})

// Only admins change status
router.patch('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const { status } = req.body
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' })

  const [result] = await pool.query('UPDATE reports SET status = ? WHERE id = ?', [status, req.params.id])
  if (!result.affectedRows) return res.status(404).json({ error: 'Report not found.' })
  const [rows] = await pool.query(`${SELECT} WHERE r.id = ?`, [req.params.id])
  res.json(rows[0])
})

// Owner or admin can delete
router.delete('/:id', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT user_id, image_url FROM reports WHERE id = ?', [req.params.id])
  if (!rows[0]) return res.status(404).json({ error: 'Report not found.' })
  if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only delete your own reports.' })
  }
  await pool.query('DELETE FROM reports WHERE id = ?', [req.params.id])
  removeUploadedFile(rows[0].image_url)
  res.json({ ok: true })
})

export default router
