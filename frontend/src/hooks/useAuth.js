import { useState } from 'react'

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem('token'))

  const saveToken = (value) => {
    localStorage.setItem('token', value)
    setToken(value)
  }

  const clearToken = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  return { token, saveToken, clearToken }
}

export default useAuth
