import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import useAuth from '../hooks/useAuth'
import AuthCard from '../components/AuthCard'
import CodeInput from '../components/CodeInput'

const RESEND_SECONDS = 60 // matches the server's minimum gap between codes
const EMPTY = ['', '', '', '', '', '']

// "jane.doe@usc.edu.ph" -> "ja***@usc.edu.ph"
const maskEmail = (email) => {
  const [name, domain] = email.split('@')
  return `${name.slice(0, 2)}***@${domain}`
}

// Sign-up step 2: enter the code we emailed. The account only exists after this succeeds.
export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const { verifyEmail } = useAuth()
  const email = useLocation().state?.email
  const [code, setCode] = useState(EMPTY)
  const [error, setError] = useState('')
  const [resent, setResent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(RESEND_SECONDS) // a code was just sent
  const codeRef = useRef(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // opened directly (no email passed along)? start from sign up
  if (!email) return <Navigate to="/signup" replace />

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
      await verifyEmail(email, code.join(''))
      navigate('/')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const handleResend = async () => {
    if (cooldown > 0) return
    setError('')
    try {
      await api.post('/auth/resend-verification', { email })
      setCode(EMPTY)
      setResent(true)
      setCooldown(RESEND_SECONDS)
      codeRef.current?.focus()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthCard
      title="Verify your email."
      subtitle={`We sent a six-digit code to ${maskEmail(email)}. Enter it below to finish creating your account. It expires in 10 minutes.`}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label>Verification Code</label>
          <CodeInput ref={codeRef} code={code} onChange={setCode} />
        </div>

        {error && <p className="form-error">{error}</p>}
        {resent && <p className="form-success">A new code has been sent.</p>}

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? 'Verifying…' : 'Verify & create account'}
        </button>
      </form>

      <p className="auth-sub resend">
        Didn't receive the code? Check your spam folder or{' '}
        {cooldown > 0 ? (
          <span>re-send in {cooldown}s</span>
        ) : (
          <button type="button" className="link link-btn" onClick={handleResend}>
            re-send.
          </button>
        )}
      </p>

      <p className="auth-switch">
        Wrong email? <Link to="/signup" className="link">Start over.</Link>
      </p>
    </AuthCard>
  )
}
