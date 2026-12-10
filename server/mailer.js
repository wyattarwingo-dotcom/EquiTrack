import nodemailer from 'nodemailer'
import 'dotenv/config'

const { BREVO_API_KEY, BREVO_SENDER, GMAIL_USER, GMAIL_APP_PASSWORD } = process.env

// Three ways to deliver the reset code, tried in this order:
//  1. Brevo (HTTPS API)  -> works on hosts that block SMTP, like Render's free tier
//  2. Gmail (SMTP)       -> works on a normal computer (e.g. localhost)
//  3. Neither configured -> the code is printed in the server log instead
const gmail = GMAIL_USER && GMAIL_APP_PASSWORD
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
      // Fail fast if the host blocks SMTP instead of hanging the request
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 10000,
    })
  : null

function emailHtml(code, minutes) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:420px">
      <h2 style="color:#006b3f">EquiTrack</h2>
      <p>Use this code to reset your password:</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>
      <p>It expires in ${minutes} minutes. If you did not ask for this, you can ignore this email.</p>
    </div>`
}

function emailText(code, minutes) {
  return `Your EquiTrack password reset code is ${code}.\n\nIt expires in ${minutes} minutes. If you did not ask for this, you can ignore this email.`
}

async function sendWithBrevo(to, code, minutes) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'EquiTrack', email: BREVO_SENDER },
      to: [{ email: to }],
      subject: 'Your EquiTrack password reset code',
      htmlContent: emailHtml(code, minutes),
      textContent: emailText(code, minutes),
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`Brevo responded ${res.status}: ${await res.text()}`)
}

async function sendWithGmail(to, code, minutes) {
  await gmail.sendMail({
    from: `"EquiTrack" <${GMAIL_USER}>`,
    to,
    subject: 'Your EquiTrack password reset code',
    text: emailText(code, minutes),
    html: emailHtml(code, minutes),
  })
}

// Sends the reset code by email. Never throws: if email can't be sent,
// the code is printed in the server log so the flow still works.
export async function sendResetCode(to, code, minutes) {
  let emailed = false

  try {
    if (BREVO_API_KEY && BREVO_SENDER) {
      await sendWithBrevo(to, code, minutes)
      emailed = true
    } else if (gmail) {
      await sendWithGmail(to, code, minutes)
      emailed = true
    }
  } catch (err) {
    console.error('[EquiTrack] Could not send email:', err.message)
  }

  // Console fallback for demos / development (hidden when NODE_ENV=production and email worked)
  if (!emailed || process.env.NODE_ENV !== 'production') {
    console.log(`[EquiTrack] Password reset code for ${to}: ${code}`)
  }
  return emailed
}