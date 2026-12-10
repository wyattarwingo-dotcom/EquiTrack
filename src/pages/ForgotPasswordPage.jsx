import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import AuthCard from '../components/AuthCard'
import TextInput from '../components/TextInput'
import { MailIcon } from '../components/Icons'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const clean = email.trim()
    if (!EMAIL_RE.test(clean)) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await api.post('/auth/forgot', { email: clean })
      navigate('/verify', { state: { email: clean } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthCard
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a 6-digit code to reset your password."
    >
      <form onSubmit={handleSubmit} noValidate>
        <TextInput
          id="fp-email" label="Email address" type="email"
          icon={<MailIcon />} placeholder="email@address.com"
          value={email} onChange={(e) => setEmail(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? 'Sending code…' : 'Send code'}
        </button>
      </form>

      <p className="auth-switch">
        <Link to="/signin" className="link">Go back to Sign In.</Link>
      </p>
    </AuthCard>
  )
}
