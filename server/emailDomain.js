import 'dotenv/config'

// Which email domains may create an account. Comma-separated in .env, e.g.
//   ALLOWED_EMAIL_DOMAINS=usc.edu.ph,student.usc.edu.ph
// Defaults to usc.edu.ph. Subdomains (like cs.usc.edu.ph) are accepted too.
export const ALLOWED_DOMAINS = (process.env.ALLOWED_EMAIL_DOMAINS || 'usc.edu.ph')
  .split(',')
  .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
  .filter(Boolean)

export function isSchoolEmail(email) {
  if (typeof email !== 'string') return false
  const domain = email.trim().toLowerCase().split('@').pop()
  return ALLOWED_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))
}

export const SCHOOL_EMAIL_MESSAGE =
  `Please use your school email (${ALLOWED_DOMAINS.map((d) => `@${d}`).join(' or ')}).`
