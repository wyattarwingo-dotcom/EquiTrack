import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import TextInput from '../components/TextInput'
import { MailIcon, LockIcon } from '../components/Icons'
import useAuth from '../hooks/useAuth'
import { api } from '../api'

export default function SignInPage() {
  const navigate = useNavigate()
  const notice = useLocation().state?.message // e.g. "Password updated"
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      if (err.data?.needsVerification) {
        // signed up earlier but never entered the code: send a fresh one and continue there
        const cleanEmail = email.trim().toLowerCase()
        await api.post('/auth/resend-verification', { email: cleanEmail }).catch(() => {})
        navigate('/verify-email', { state: { email: cleanEmail } })
        return
      }
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard title="Sign in" subtitle="Log in by entering your email address and password.">
      <form onSubmit={handleSubmit} noValidate>
        <TextInput
          id="email" label="Email address" type="email"
          icon={<MailIcon />} placeholder="email@address.com"
          value={email} onChange={(e) => setEmail(e.target.value)}
        />
        <TextInput
          id="password" label="Password" type="password"
          icon={<LockIcon />} placeholder="Enter your password"
          value={password} onChange={(e) => setPassword(e.target.value)}
        />

        <Link to="/forgot-password" className="link small">Forgot password?</Link>

        {notice && !error && <p className="form-success">{notice}</p>}
        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="auth-switch">
        Don't have an account? <Link to="/signup" className="link">Sign up here</Link>
      </p>
    </AuthCard>
  )
}
