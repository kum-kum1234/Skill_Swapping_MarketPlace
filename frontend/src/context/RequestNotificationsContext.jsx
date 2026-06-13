import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchRequestNotifications } from '../services/requestService'
import { useAuthContext } from './AuthContext'

const RequestNotificationsContext = createContext(null)

export function RequestNotificationsProvider({ children }) {
  const { token, isAuthenticated } = useAuthContext()
  const [pendingCount, setPendingCount] = useState(0)
  const [recentIncoming, setRecentIncoming] = useState([])

  const refreshNotifications = useCallback(async () => {
    if (!token) {
      setPendingCount(0)
      setRecentIncoming([])
      return
    }
    try {
      const response = await fetchRequestNotifications(token)
      setPendingCount(response.data.count || 0)
      setRecentIncoming(response.data.recent || [])
    } catch {
      setPendingCount(0)
      setRecentIncoming([])
    }
  }, [token])

  useEffect(() => {
    if (!isAuthenticated) return undefined
    refreshNotifications()
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshNotifications()
      }
    }, 60000)
    return () => clearInterval(interval)
  }, [isAuthenticated, refreshNotifications])

  const value = useMemo(
    () => ({
      pendingCount,
      recentIncoming,
      refreshNotifications,
    }),
    [pendingCount, recentIncoming, refreshNotifications],
  )

  return (
    <RequestNotificationsContext.Provider value={value}>
      {children}
    </RequestNotificationsContext.Provider>
  )
}

export function useRequestNotifications() {
  const context = useContext(RequestNotificationsContext)
  if (!context) {
    throw new Error('useRequestNotifications must be used inside RequestNotificationsProvider')
  }
  return context
}
