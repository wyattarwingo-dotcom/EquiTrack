import { useEffect, useState } from 'react'
import { api, getToken, setToken } from '../api'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // only "loading" if there's a saved token we still need to verify
  const [loading, setLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    api.get('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setToken(null)) // expired or invalid token
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password })
    setToken(data.token)
    setUser(data.user)
  }

  // Step 1 of sign-up: the server emails a code. No account (or token) exists yet.
  const register = (fields) => api.post('/auth/register', fields)

  // Step 2: the right code creates the account and signs the user in.
  const verifyEmail = async (email, code) => {
    const data = await api.post('/auth/verify-email', { email, code })
    setToken(data.token)
    setUser(data.user)
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, verifyEmail, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
