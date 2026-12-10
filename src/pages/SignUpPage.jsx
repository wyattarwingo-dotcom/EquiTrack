import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import TextInput from '../components/TextInput'
import { MailIcon, LockIcon, UserIcon, IdIcon } from '../components/Icons'
import useAuth from '../hooks/useAuth'
import { isSchoolEmail, SCHOOL_EMAIL_MESSAGE } from '../data/constants'

export default function SignUpPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !email || !password) {
      setError('Please fill in your name, email and password.')
      return
    }
    if (!isSchoolEmail(email)) {
      setError(SCHOOL_EMAIL_MESSAGE)
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const data = await register({ name, email, password, studentId })
      navigate('/verify-email', { state: { email: data.email } })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard title="Create Your Account">
      <form onSubmit={handleSubmit} noValidate>
        <TextInput
          id="su-name" label="Full name"
          icon={<UserIcon />} placeholder="Juan Dela Cruz"
          value={name} onChange={(e) => setName(e.target.value)}
        />
        <TextInput
          id="su-sid" label="Student ID (optional)"
          icon={<IdIcon />} placeholder="25100001"
          value={studentId} onChange={(e) => setStudentId(e.target.value)}
        />
        <TextInput
          id="su-email" label="School email address" type="email"
          icon={<MailIcon />} placeholder="yourname@usc.edu.ph"
          value={email} onChange={(e) => setEmail(e.target.value)}
        />
        <TextInput
          id="su-password" label="Password" type="password"
          icon={<LockIcon />} placeholder="At least 8 characters"
          value={password} onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? 'Sending code…' : 'Create Account'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/signin" className="link">Log in here</Link>
      </p>
    </AuthCard>
  )
}
