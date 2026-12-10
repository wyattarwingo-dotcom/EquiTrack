import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import AuthCard from '../components/AuthCard'

const RESEND_SECONDS = 60 // matches the server's minimum gap between codes

// "jane.doe@gmail.com" -> "ja***@gmail.com"
const maskEmail = (email) => {
  const [name, domain] = email.split('@')
  return `${name.slice(0, 2)}***@${domain}`
}

export default function VerifyCodePage() {
  const navigate = useNavigate()
  const email = useLocation().state?.email
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState('')
  const [resent, setResent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(RESEND_SECONDS) // a code was just sent
  const inputs = useRef([])

  // counts the resend timer down once per second
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // opened directly (no email passed along)? start from the beginning
  if (!email) return <Navigate to="/forgot-password" replace />

  const setDigit = (i, value) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...code]
    next[i] = digit
    setCode(next)
    if (digit && i < 5) inputs.current[i + 1]?.focus()
  }

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !code[i] && i > 0) inputs.current[i - 1]?.focus()
    if (e.key === 'ArrowLeft' && i > 0) inputs.current[i - 1]?.focus()
    if (e.key === 'ArrowRight' && i < 5) inputs.current[i + 1]?.focus()
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    e.preventDefault()
    const next = ['', '', '', '', '', '']
    pasted.split('').forEach((d, idx) => (next[idx] = d))
    setCode(next)
    inputs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (code.some((d) => d === '')) {
      setError('Please enter the full 6-digit code.')
      return
    }
    setError('')
    setResent(false)
    setBusy(true)
    try {
      const joined = code.join('')
      await api.post('/auth/verify-code', { email, code: joined })
      navigate('/new-password', { state: { email, code: joined } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const handleResend = async () => {
    if (cooldown > 0) return
    setError('')
    try {
      await api.post('/auth/forgot', { email })
      setCode(['', '', '', '', '', ''])
      setResent(true)
      setCooldown(RESEND_SECONDS)
      inputs.current[0]?.focus()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthCard
      title="Verify it's you."
      subtitle={`We sent a six-digit code to ${maskEmail(email)}. Enter it below to reset your password. It expires in 10 minutes.`}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label>Reset Code</label>
          <div className="code-row" onPaste={handlePaste}>
            {code.map((digit, i) => (
              <span key={i} className="code-cell">
                {i === 3 && <span className="code-dash">–</span>}
                <input
                  ref={(el) => (inputs.current[i] = el)}
                  className="code-box"
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  aria-label={`Digit ${i + 1}`}
                />
              </span>
            ))}
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}
        {resent && <p className="form-success">A new code has been sent.</p>}

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? 'Checking…' : 'Continue'}
        </button>
      </form>

      <p className="auth-sub resend">
        Didn't receive the code?{' '}
        {cooldown > 0 ? (
          <span>Re-send in {cooldown}s</span>
        ) : (
          <button type="button" className="link link-btn" onClick={handleResend}>
            Re-send.
          </button>
        )}
      </p>

      <p className="auth-switch">
        <Link to="/signin" className="link">Go back to Sign In.</Link>
      </p>
    </AuthCard>
  )
}
