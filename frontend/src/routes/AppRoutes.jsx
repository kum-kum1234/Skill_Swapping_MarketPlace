import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../components/common/ProtectedRoute'
import MainLayout from '../components/layout/MainLayout'
import { useAuthContext } from '../context/AuthContext'
import LandingPage from '../pages/LandingPage'
import RegisterPage from '../pages/auth/RegisterPage'
import DashboardPage from '../pages/dashboard/DashboardPage'
import ProfilePage from '../pages/dashboard/ProfilePage'
import LoginPage from '../pages/auth/LoginPage'

function AppRoutes() {
  const { token, user, loadCurrentUser } = useAuthContext()

  useEffect(() => {
    if (token && !user) {
      loadCurrentUser()
    }
  }, [token, user, loadCurrentUser])

  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  )
}

export default AppRoutes
