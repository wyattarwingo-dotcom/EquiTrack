import logo from '../assets/logo-white.png'
import seal from '../assets/usc-seal.png'
import { Link } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

export default function Navbar({ theme, onToggleTheme }) {
  const { user, logout } = useAuth()

  return (
    <header className="navbar">
      <div className="nav-left">
        <img src={seal} alt="University of San Carlos seal" className="brand-seal" />
        <span className="nav-divider" />
        <Link to="/" className="brand">
          <img src={logo} alt="" className="brand-logo" />
          <span className="brand-name"><span>Equi</span>Track</span>
        </Link>
      </div>

      <div className="nav-actions">
        <Link to="/archive" className="nav-link">Archive</Link>

        <button className="switch" onClick={onToggleTheme} aria-label="Toggle dark mode">
          <span className="switch-knob">{theme === 'light' ? '☀️' : '🌙'}</span>
        </button>

        {user ? (
          <>
            <span className="nav-user">
              {user.name.split(' ')[0]}
              {user.role === 'admin' && <span className="role-tag">Admin</span>}
            </span>
            <button className="btn btn-primary btn-pill" onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/signin" className="nav-link">Login</Link>
            <Link to="/signup" className="btn btn-primary btn-pill">Sign Up</Link>
          </>
        )}
      </div>
    </header>
  )
}
