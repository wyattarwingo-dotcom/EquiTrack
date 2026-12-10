// Fills the database with an admin, a student, and the 10 sample reports.
// Run once with:  npm run seed
import bcrypt from 'bcryptjs'
import pool from './db.js'

const reports = [
  ['Broken Pipe', 'Broken pipe near CR is falling off the wall', 'Fr. Lawrence Bunzel Building (LB)', 'CR Near Room 467', 'Pending'],
  ['Broken Ceiling Tile', 'Ceiling tile has fallen in the hallway', 'Fr. Lawrence Bunzel Building (LB)', 'Hallway 3F', 'Pending'],
  ['Aircon Not Working', 'Aircon unit does not turn on', 'Michael Richartz Center (MR)', 'Room 201', 'Pending'],
  ['Broken Chair', 'Chair leg is broken', 'Joseph Baumgartner Learning Resource Center (JBLRC)', 'Reading Area', 'Pending'],
  ['Flickering Light', 'Fluorescent light keeps flickering', 'University Dormitory', 'Room 105', 'In Progress'],
  ['Leaking Faucet', 'Faucet in the restroom keeps dripping', 'University Dormitory', 'Restroom 2F', 'In Progress'],
  ['Projector Issue', 'Projector shows a green tint', 'Michael Richartz Center (MR)', 'Room 305', 'In Progress'],
  ['Broken Door Lock', 'Door lock will not latch', 'Fr. Lawrence Bunzel Building (LB)', 'Room 410', 'Resolved'],
  ['Missing Whiteboard Marker', 'No markers available in the room', 'Joseph Baumgartner Learning Resource Center (JBLRC)', 'Room 102', 'Resolved'],
  ['Broken Window', 'Window latch is damaged', 'University Dormitory', 'Room 220', 'Resolved'],
]

const adminHash = await bcrypt.hash('admin12345', 10)
const studentHash = await bcrypt.hash('student12345', 10)

await pool.query('DELETE FROM reports')
await pool.query("DELETE FROM users WHERE email IN ('admin@equitrack.test', 'student@equitrack.test')")

await pool.query(
  'INSERT INTO users (name, email, student_id, password_hash, role) VALUES (?, ?, ?, ?, ?)',
  ['Admin', 'admin@equitrack.test', null, adminHash, 'admin'],
)
const [student] = await pool.query(
  'INSERT INTO users (name, email, student_id, password_hash, role) VALUES (?, ?, ?, ?, ?)',
  ['Sample Student', 'student@equitrack.test', '25100001', studentHash, 'student'],
)

for (const [title, problem, building, room, status] of reports) {
  await pool.query(
    'INSERT INTO reports (user_id, title, problem, building, room, status) VALUES (?, ?, ?, ?, ?, ?)',
    [student.insertId, title, problem, building, room, status],
  )
}

console.log('Seeded.\n  admin@equitrack.test / admin12345\n  student@equitrack.test / student12345')
await pool.end()
