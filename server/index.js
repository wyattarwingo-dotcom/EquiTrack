import fs from 'node:fs'
import path from 'node:path'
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

// In production the same server also serves the built website (the `dist` folder),
// so the whole app lives behind one link. Any non-API route falls back to index.html
// so React Router pages (like /signin) still work on refresh.
const dist = path.join(import.meta.dirname, '..', 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next()
    res.sendFile(path.join(dist, 'index.html'))
  })
}

// Catch-all error handler so a DB hiccup returns JSON instead of crashing
app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

const port = process.env.PORT || 3001
app.listen(port, () => console.log(`EquiTrack running on port ${port}`))
