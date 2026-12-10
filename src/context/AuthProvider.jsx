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

  const register = async (fields) => {
    const data = await api.post('/auth/register', fields)
    setToken(data.token)
    setUser(data.user)
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
