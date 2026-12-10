import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'

export const UPLOAD_DIR = path.join(import.meta.dirname, 'uploads')
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// Only these types are accepted. The file extension comes from this map,
// never from the user's filename, so nobody can sneak in a .html or .exe.
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + EXT[file.mimetype]),
  }),
  limits: { fileSize: MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (EXT[file.mimetype]) return cb(null, true)
    cb(new Error('Image must be a JPG, PNG, WEBP or GIF.'))
  },
})

// Express middleware: accepts one optional file in the "image" field
// and turns upload problems into friendly JSON errors.
export function handleImageUpload(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next()
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : err.message
    res.status(400).json({ error: message })
  })
}

// Deletes an uploaded file given its public URL like "/uploads/abc.jpg"
export function removeUploadedFile(imageUrl) {
  if (!imageUrl?.startsWith('/uploads/')) return
  fs.unlink(path.join(UPLOAD_DIR, path.basename(imageUrl)), () => {})
}
