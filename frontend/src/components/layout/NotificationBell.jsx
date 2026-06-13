import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRequestNotifications } from '../../context/RequestNotificationsContext'

function NotificationBell({ variant = 'default' }) {
  const { pendingCount, recentIncoming } = useRequestNotifications()
  const [open, setOpen] = useState(false)
  const isTopbar = variant === 'topbar'

  const linkClass = isTopbar ? 'topbar-icon-btn topbar-icon-btn--bell' : 'header-requests-link'
  const activeClass = isTopbar ? 'topbar-icon-btn--active' : 'header-requests-link--active'

  if (pendingCount === 0) {
    return (
      <Link to="/dashboard?tab=requests" className={linkClass} aria-label="Notifications">
        {isTopbar ? '🔔' : (
          <>
            <span className="header-requests-icon" aria-hidden="true">
              🔔
            </span>
            Requests
          </>
        )}
      </Link>
    )
  }

  return (
    <div className={`notification-bell-wrap ${isTopbar ? 'notification-bell-wrap--topbar' : ''}`}>
      <button
        type="button"
        className={`${linkClass} ${activeClass}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={`${pendingCount} new requests`}
      >
        {isTopbar ? (
          <>
            🔔
            <span className="notification-count notification-count--topbar">{pendingCount}</span>
          </>
        ) : (
          <>
            <span className="header-requests-icon" aria-hidden="true">
              🔔
            </span>
            Requests
            <span className="notification-count">{pendingCount}</span>
          </>
        )}
      </button>
      {open ? (
        <div className="notification-dropdown">
          <p className="notification-dropdown-title">
            {pendingCount} new swap request{pendingCount > 1 ? 's' : ''}
          </p>
          <ul>
            {recentIncoming.map((req) => (
              <li key={req.id}>
                <Link
                  to={`/dashboard?tab=requests&requestId=${req.id}`}
                  onClick={() => setOpen(false)}
                >
                  <strong>{req.skill}</strong> from {req.sender?.name}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to="/dashboard?tab=requests"
            className="notification-view-all"
            onClick={() => setOpen(false)}
          >
            View all requests
          </Link>
        </div>
      ) : null}
    </div>
  )
}

export default NotificationBell
