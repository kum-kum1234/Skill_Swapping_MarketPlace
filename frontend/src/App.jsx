import AppRoutes from './routes/AppRoutes'
import { AuthProvider } from './context/AuthContext'
import { RequestNotificationsProvider } from './context/RequestNotificationsContext'
import './styles/global.css'
import './styles/dashboard.css'

function App() {
  return (
    <AuthProvider>
      <RequestNotificationsProvider>
        <AppRoutes />
      </RequestNotificationsProvider>
    </AuthProvider>
  )
}

export default App
