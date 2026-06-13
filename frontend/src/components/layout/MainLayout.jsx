import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'

function MainLayout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, logoutUser } = useAuthContext()
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'
  const isDashboard = location.pathname.startsWith('/dashboard')
  const isPublicApp = !isAuthPage && !isDashboard

  const handleLogout = async () => {
    await logoutUser()
    navigate('/login')
  }

  if (isDashboard && isAuthenticated) {
    return <div className="app-shell app-shell--themed">{children}</div>
  }

  return (
    <div className="app-shell app-shell--themed">
      {isPublicApp || isAuthPage ? (
        <header className="app-header app-header--public">
          <div className="app-header-brand">
            <span className="brand-logo brand-logo--purple" aria-hidden="true">
              ⇄
            </span>
            <h1>
              <Link to="/" className="brand-link">
                Skill Swap Marketplace
              </Link>
            </h1>
          </div>
          <div className="header-actions header-actions--public">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="btn-primary btn-sm">
                  Dashboard
                </Link>
                <button type="button" className="btn-ghost-public" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              !isAuthPage && (
                <>
                  <Link to="/login" className="btn-ghost-public">
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary btn-sm">
                    Register
                  </Link>
                </>
              )
            )}
          </div>
        </header>
      ) : null}
      <main className={`app-content ${isAuthPage ? 'centered-view' : ''}`}>{children}</main>
    </div>
  )
}

export default MainLayout
