import { createContext, useContext, useMemo, useState } from 'react'
import { getCurrentUser, login, logout, register } from '../services/authService'
import { updateProfile } from '../services/userService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)

  const persistSession = (nextToken, nextUser) => {
    localStorage.setItem('token', nextToken)
    setToken(nextToken)
    setUser(nextUser)
  }

  const clearSession = () => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  const loginUser = async (credentials) => {
    setLoading(true)
    try {
      const response = await login(credentials)
      const { token: nextToken, user: nextUser } = response.data
      persistSession(nextToken, nextUser)
      return response
    } finally {
      setLoading(false)
    }
  }

  const registerUser = async (payload) => {
    setLoading(true)
    try {
      const response = await register(payload)
      return response
    } finally {
      setLoading(false)
    }
  }

  const loadCurrentUser = async () => {
    if (!token) return

    setLoading(true)
    try {
      const response = await getCurrentUser(token)
      setUser(response.data.user)
    } catch (_error) {
      clearSession()
    } finally {
      setLoading(false)
    }
  }

  const updateUserProfile = async (payload) => {
    if (!token) throw new Error('Not authenticated')
    setLoading(true)
    try {
      const response = await updateProfile(token, payload)
      setUser(response.data.user)
      return response
    } finally {
      setLoading(false)
    }
  }

  const logoutUser = async () => {
    if (token) {
      try {
        await logout(token)
      } catch (_error) {
        // Clear local session even if API logout fails.
      }
    }
    clearSession()
  }

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token),
      loginUser,
      registerUser,
      loadCurrentUser,
      updateUserProfile,
      logoutUser,
    }),
    [token, user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuthContext must be used inside AuthProvider')
  }
  return context
}
