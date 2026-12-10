import { Link } from 'react-router-dom'
import logo from '../assets/logo-white.png'

export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <Link to="/" className="brand auth-brand">
        <img src={logo} alt="" className="brand-logo" />
        <span className="brand-name"><span>Equi</span>Track</span>
      </Link>

      <div className="auth-card">
        <h1>{title}</h1>
        {subtitle && <p className="auth-sub">{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}