# EquiTrack

A campus facility-issue reporting web app. Students report broken equipment (with an optional photo)
and admins track each report from **Pending → In Progress → Resolved**.

**Stack:** React + Vite (frontend), Express (API), MySQL (database), JWT auth, bcrypt, multer (uploads).

## Features
- Sign up / log in (school email `@usc.edu.ph` only), session persists after refresh
- Forgot-password flow with a 6-digit emailed code
- Browse, search and filter reports by status and building
- Upload reports with photos; owners and admins can delete
- Admins change report status; resolved reports move to the Archive page
- Dark / light theme

## Setup
1. Start MySQL (e.g. XAMPP) and run `server/schema.sql`.
2. In `server/`, copy `.env.example` to `.env` and fill it in.
3. Install and seed (once):
   ```
   cd server
   npm install
   npm run seed
   ```
4. Run (two terminals):
   ```
   cd server && npm run dev     # API on :3001
   npm install && npm run dev   # website on :5173
   ```
5. Open http://localhost:5173

## Test accounts (created by the seed script)
- Admin: `admin@equitrack.test` / `admin12345`
- Student: `student@equitrack.test` / `student12345`

> `npm run seed` deletes all existing reports. Only run it on a fresh database.

## API
`POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`
`POST /api/auth/forgot` · `POST /api/auth/verify-code` · `POST /api/auth/reset-password`
`GET /api/reports` · `POST /api/reports` · `PATCH /api/reports/:id/status` (admin) · `DELETE /api/reports/:id`
