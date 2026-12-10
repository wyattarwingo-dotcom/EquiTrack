import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import AuthCard from '../components/AuthCard'
import TextInput from '../components/TextInput'
import { LockIcon } from '../components/Icons'

export default function NewPasswordPage() {
  const navigate = useNavigate()
  const { email, code } = useLocation().state || {}
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // opened directly (no verified code)? start from the beginning
  if (!email || !code) return <Navigate to="/forgot-password" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await api.post('/auth/reset-password', { email, code, password })
      navigate('/signin', { state: { message: 'Password updated. You can now sign in.' } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthCard
      title="New password"
      subtitle="Your new password must be different from your old one, and must have at least 8 characters."
    >
      <form onSubmit={handleSubmit} noValidate>
        <TextInput
          id="np-new" label="New password" type="password"
          icon={<LockIcon />} placeholder="Enter new password"
          value={password} onChange={(e) => setPassword(e.target.value)}
        />
        <TextInput
          id="np-confirm" label="Confirm password" type="password"
          icon={<LockIcon />} placeholder="Confirm new password"
          value={confirm} onChange={(e) => setConfirm(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? 'Saving…' : 'Reset Password'}
        </button>
      </form>

      <p className="auth-switch">
        <Link to="/signin" className="link">Go back to Sign In.</Link>
      </p>
    </AuthCard>
  )
}
