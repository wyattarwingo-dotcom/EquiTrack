# EquiTrack

A campus facility-issue reporting web app. Students report broken equipment or facility problems
(with an optional photo), and admins track each report from **Pending → In Progress → Resolved**.

**Live site:** https://equitrack-fkmv.onrender.com
**Source code:** https://github.com/wyattarwingo-dotcom/EquiTrack

> The live site runs on a free hosting plan that goes to sleep when idle, so the **first load can take
> up to a minute**. Please wait and refresh once if it looks stuck.

## Test accounts

| Role    | Email                    | Password       |
|---------|--------------------------|----------------|
| Admin   | `admin@equitrack.test`   | `admin12345`   |
| Student | `student@equitrack.test` | `student12345` |

You can also create your own student account with any `@usc.edu.ph` email on the Sign Up page.

## Features

- **Accounts:** sign up and log in (school email `@usc.edu.ph` only); the session survives a page refresh
- **Email verification:** sign-up sends a 6-digit code to the school email (expires in 10 minutes, limited attempts, 60-second resend gap). The account is only created once the code is entered, so nobody can register an address they don't own
- **Password reset:** forgot-password flow with a 6-digit code sent by email (expires in 10 minutes, limited attempts)
- **Reports:** submit a report with a title, description, building, room and an optional photo
- **Browse:** search by keyword, filter by status and building, and paginate the results (6 per page)
- **Status tracking:** admins change a report's status; resolved reports move to the **Archive** page
- **Permissions:** students can delete their own reports; admins can update or delete any report
- **Responsive design** with a dark / light theme toggle
- **Input validation and error messages** on both the website and the server

## Tech stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 19, Vite, React Router, plain CSS |
| Backend   | Node.js, Express 5 (REST API) |
| Database  | MySQL (local: XAMPP, live: TiDB Cloud) |
| Security  | bcrypt password hashing, JWT authentication, role-based access |
| Uploads   | multer (images saved on the server) |
| Email     | Brevo API (live), Gmail SMTP (optional, local) |
| Hosting   | Render (web service) + TiDB Cloud (database) |

## Project structure

```
equitrack/
├── src/                  # React frontend
│   ├── pages/            # Browse, Sign in/up, password reset pages
│   ├── components/       # Navbar, report cards, modals, pagination, ...
│   ├── context/, hooks/  # Auth state, theme, helpers
│   └── styles/           # CSS and design tokens
└── server/               # Express API
    ├── routes/           # auth.js, reports.js
    ├── middleware/       # JWT + role checks
    ├── schema.sql        # Database tables (local MySQL)
    ├── schema.cloud.sql  # Same tables for a cloud database
    ├── seed.js           # Creates test accounts and sample reports
    └── mailer.js         # Sends reset codes
```

## Run it locally

**Requirements:** Node.js, and MySQL (for example XAMPP).

1. **Start MySQL** (XAMPP Control Panel → Start), then run `server/schema.sql` in phpMyAdmin (SQL tab).
2. **Create the settings file:** in `server/`, copy `.env.example` to `.env` and fill it in.
   For XAMPP the defaults work; just set `JWT_SECRET` to any long random text.
3. **Install and seed** (first time only):
   ```
   cd server
   npm install
   npm run seed
   ```
4. **Run the backend and the website** in two terminals:
   ```
   cd server && npm run dev        # API on http://localhost:3001
   npm install && npm run dev      # website on http://localhost:5173
   ```
5. Open http://localhost:5173

> `npm run seed` deletes all existing reports, so only run it on a fresh database.

### Environment variables (`server/.env`)

| Variable | Purpose |
|----------|---------|
| `PORT` | API port (default 3001) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `DB_SSL` | set to `true` for cloud databases (leave empty locally) |
| `JWT_SECRET` | secret used to sign login tokens (required) |
| `BREVO_API_KEY`, `BREVO_SENDER` | send reset emails through Brevo (used on the live site) |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | optional: send reset emails through Gmail (local only) |

If no email settings are provided, reset and verification codes are printed in the server log instead of being emailed (handy for local testing).

## Deployment

The live site is a single Render web service: the Express server also serves the built website.

- **Build command:** `npm install --include=dev && npm run build && cd server && npm install`
- **Start command:** `cd server && node index.js`
- The database is a free TiDB Cloud cluster (tables created with `server/schema.cloud.sql`).
- **Already deployed before email verification was added?** Re-run `server/schema.cloud.sql` once. It only creates the new `pending_registrations` table and leaves existing data alone.
- All settings are provided as environment variables on Render. No secrets are stored in this repository.

**Notes about the free hosting:**
- The site sleeps when idle, so the first request after a break is slow.
- Uploaded photos are stored on the server's disk, which is reset when the service restarts, so older photos may disappear. Reports and accounts are kept safely in the database.
- Password-reset emails are sent through Brevo and may arrive in the spam folder.

## API overview

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | public | Start sign-up: validate the form and email a 6-digit code |
| POST | `/api/auth/verify-email` | public | Check the code, create the student account and log in |
| POST | `/api/auth/resend-verification` | public | Email a fresh code for a sign-up in progress |
| POST | `/api/auth/login` | public | Log in, returns a token |
| GET | `/api/auth/me` | logged in | Current user |
| POST | `/api/auth/forgot` | public | Email a reset code |
| POST | `/api/auth/verify-code` | public | Check a reset code |
| POST | `/api/auth/reset-password` | public | Set a new password |
| GET | `/api/reports` | public | List reports |
| POST | `/api/reports` | logged in | Create a report (with optional photo) |
| PATCH | `/api/reports/:id/status` | admin | Change a report's status |
| DELETE | `/api/reports/:id` | owner or admin | Delete a report |
