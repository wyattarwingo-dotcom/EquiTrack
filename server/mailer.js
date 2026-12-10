import nodemailer from 'nodemailer'
import 'dotenv/config'

const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env

// No Gmail details in .env -> no transporter -> codes are printed in the terminal instead
const transporter = GMAIL_USER && GMAIL_APP_PASSWORD
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
      // Fail fast if the host blocks SMTP (e.g. Render's free tier) instead of hanging the request
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 10000,
    })
  : null

// Sends the reset code by email. Never throws: if email can't be sent,
// the code is printed in the server terminal so the flow still works.
export async function sendResetCode(to, code, minutes) {
  let emailed = false

  if (transporter) {
    try {
      await transporter.sendMail({
        from: `"EquiTrack" <${GMAIL_USER}>`,
        to,
        subject: 'Your EquiTrack password reset code',
        text: `Your EquiTrack password reset code is ${code}.\n\nIt expires in ${minutes} minutes. If you did not ask for this, you can ignore this email.`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:420px">
            <h2 style="color:#006b3f">EquiTrack</h2>
            <p>Use this code to reset your password:</p>
            <p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>
            <p>It expires in ${minutes} minutes. If you did not ask for this, you can ignore this email.</p>
          </div>`,
      })
      emailed = true
    } catch (err) {
      console.error('[EquiTrack] Could not send email:', err.code, err.message, err.errors?.map((e) => e.code || e.message))
    }
  }

  // Console fallback for demos / development (hidden when NODE_ENV=production and email worked)
  if (!emailed || process.env.NODE_ENV !== 'production') {
    console.log(`[EquiTrack] Password reset code for ${to}: ${code}`)
  }
  return emailed
}
