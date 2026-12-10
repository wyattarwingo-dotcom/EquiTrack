import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import authRoutes from './routes/auth.js'
import reportRoutes from './routes/reports.js'
import { UPLOAD_DIR } from './uploads.js'

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET. Copy .env.example to .env and fill it in.')
  process.exit(1)
}

const app = express()
app.use(cors())
app.use(express.json())

// uploaded photos are served from /uploads/<file>
app.use('/uploads', express.static(UPLOAD_DIR))

app.use('/api/auth', authRoutes)
app.use('/api/reports', reportRoutes)

// Catch-all error handler so a DB hiccup returns JSON instead of crashing
app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

const port = process.env.PORT || 3001
app.listen(port, () => console.log(`EquiTrack API running on http://localhost:${port}`))
