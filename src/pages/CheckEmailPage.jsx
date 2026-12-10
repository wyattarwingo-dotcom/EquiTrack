import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'

export default function CheckEmailPage() {
  const navigate = useNavigate()
  const [resent, setResent] = useState(false)

  return (
    <AuthCard title="Check your email">
      <p className="auth-sub">
        We have sent a password recovery instructions to your email address.
      </p>

      <p className="auth-sub">
        Didn't receive the email? Check your spam folder or try to{' '}
        <button type="button" className="link link-btn" onClick={() => setResent(true)}>
          Re-send the message.
        </button>
      </p>

      {resent && <p className="form-success">Email sent again. Check your inbox.</p>}

      <button type="button" className="btn-block" onClick={() => navigate('/signin')}>
        Go back to Sign In
      </button>
    </AuthCard>
  )
}