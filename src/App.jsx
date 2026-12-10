import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import BrowsePage from './pages/BrowsePage'
import SignInPage from './pages/SignInPage'
import SignUpPage from './pages/SignUpPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import CheckEmailPage from './pages/CheckEmailPage'
import NewPasswordPage from './pages/NewPasswordPage'
import VerifyCodePage from './pages/VerifyCodePage'
import VerifyEmailPage from './pages/VerifyEmailPage'
import useTheme from './hooks/useTheme'

// pages that should NOT show the navbar
const AUTH_PATHS = ['/signin', '/signup', '/forgot-password', '/check-email', '/new-password', '/verify', '/verify-email']

export default function App() {
  const [theme, toggleTheme] = useTheme()
  const { pathname } = useLocation()
  const isAuth = AUTH_PATHS.includes(pathname)

  return (
    <>
      {!isAuth && <Navbar theme={theme} onToggleTheme={toggleTheme} />}
      <Routes>
        <Route path="/" element={<BrowsePage key="dashboard" />} />
        <Route path="/archive" element={<BrowsePage key="archive" archive />} />
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/check-email" element={<CheckEmailPage />} />
        <Route path="/new-password" element={<NewPasswordPage />} />
        <Route path="/verify" element={<VerifyCodePage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
      </Routes>
    </>
  )
}
