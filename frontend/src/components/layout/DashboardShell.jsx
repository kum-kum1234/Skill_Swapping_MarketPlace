import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { roleLabel } from '../../constants/roleConfig'
import { tabDescription } from '../../constants/tabMeta'
import { useAuthContext } from '../../context/AuthContext'
import { profileInitial } from '../../utils/formatters'
import NotificationBell from './NotificationBell'

function DashboardShell({ activeTab, onTabChange, tabs, pendingCount, children }) {
  const { user, logoutUser } = useAuthContext()
  const navigate = useNavigate()
  const [, setSearchParams] = useSearchParams()
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const menuRef = useRef(null)

  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0]

  useEffect(() => {
    setMenuOpen(false)
    setSidebarOpen(false)
  }, [activeTab])

  useEffect(() => {
    const onDocClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [])

  const handleLogout = async () => {
    await logoutUser()
    navigate('/login')
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const q = searchText.trim()
    onTabChange('explore')
    const next = new URLSearchParams()
    next.set('tab', 'explore')
    if (q) next.set('q', q)
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="dashboard-shell">
      {sidebarOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-logo brand-logo--purple" aria-hidden="true">
            ⇄
          </span>
          <span className="sidebar-brand-text">Skill Swap Marketplace</span>
        </div>

        <div className="sidebar-user">
          <span className="sidebar-avatar">
            {user?.profilePhoto ? (
              <img src={user.profilePhoto} alt="" />
            ) : (
              profileInitial(user?.name)
            )}
          </span>
          <div className="sidebar-user-meta">
            <strong>{user?.name}</strong>
            <span className="sidebar-role">{roleLabel(user?.category)}</span>
            <span className="sidebar-xp">★ XP {user?.xp ?? 0}</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`sidebar-nav-item ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              <span className="sidebar-nav-icon" aria-hidden="true">
                {tab.icon}
              </span>
              {tab.label}
              {tab.id === 'requests' && pendingCount > 0 ? (
                <span className="sidebar-nav-badge">{pendingCount}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-nav-item sidebar-logout" onClick={handleLogout}>
            <span className="sidebar-nav-icon" aria-hidden="true">
              ⎋
            </span>
            Logout
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            type="button"
            className="sidebar-toggle"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </button>

          <form className="topbar-search" onSubmit={handleSearch}>
            <span className="topbar-search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search skills, people, categories..."
              aria-label="Search"
            />
          </form>

          <div className="topbar-actions">
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => onTabChange('messages')}
              aria-label="Messages"
            >
              💬
            </button>
            <NotificationBell variant="topbar" />
            <div className="header-user-menu topbar-user-menu" ref={menuRef}>
              <button
                type="button"
                className="topbar-user-trigger"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
              >
                <span className="header-avatar header-avatar--sm">
                  {user?.profilePhoto ? (
                    <img src={user.profilePhoto} alt="" />
                  ) : (
                    profileInitial(user?.name)
                  )}
                </span>
                <span className="topbar-username">{user?.name}</span>
                <span className="header-chevron" aria-hidden="true">
                  ▾
                </span>
              </button>
              {menuOpen ? (
                <div className="header-user-dropdown">
                  <p className="header-user-dropdown-name">{user?.name}</p>
                  <p className="header-user-dropdown-email">{user?.email}</p>
                  <button type="button" onClick={() => navigate('/profile')}>
                    My profile
                  </button>
                  <button type="button" onClick={handleLogout}>
                    Log out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {activeTab !== 'overview' ? (
            <header className="page-header">
              <div>
                <h1 className="page-header-title">{currentTab?.label}</h1>
                <p className="page-header-desc">{tabDescription(activeTab)}</p>
              </div>
              {activeTab === 'skills' ? (
                <button type="button" className="btn-primary" onClick={() => onTabChange('skills')}>
                  + Add skill
                </button>
              ) : null}
            </header>
          ) : null}

          {children}
        </div>
      </div>
    </div>
  )
}

export default DashboardShell
