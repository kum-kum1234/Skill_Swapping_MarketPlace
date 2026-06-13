import { USER_CATEGORIES } from '../../constants/skillOptions'
import SessionPanel from './SessionPanel'

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

function RequestDetailPanel({
  request,
  currentUserId,
  token,
  onSessionUpdate,
  onClose,
  children,
}) {
  if (!request) {
    return (
      <section className="request-detail-panel request-detail-empty">
        <p className="helper-text">Select a request from the list to see full details.</p>
      </section>
    )
  }

  const isIncoming = request.receiverId === currentUserId
  const other = isIncoming ? request.sender : request.receiver

  return (
    <section className="request-detail-panel">
      <header className="request-detail-header">
        <h3>Request details</h3>
        {onClose ? (
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
        ) : null}
      </header>

      <p className={`status-badge status-${request.status}`}>{request.status}</p>

      <dl className="detail-list">
        <dt>Direction</dt>
        <dd>{isIncoming ? 'Incoming — someone wants to swap with you' : 'Outgoing — you sent this'}</dd>

        <dt>Skill</dt>
        <dd>{request.skill}</dd>

        <dt>{isIncoming ? 'From' : 'To'}</dt>
        <dd>
          <strong>{other?.name}</strong>
          <span className="detail-sub">
            {USER_CATEGORIES[other?.category]} · Rating {other?.rating ?? 0} · XP {other?.xp ?? 0}
          </span>
          {other?.email ? <span className="detail-sub">{other.email}</span> : null}
          {other?.bio ? <p className="profile-bio">{other.bio}</p> : null}
        </dd>

        <dt>Message</dt>
        <dd>{request.message || 'No message provided'}</dd>

        <dt>Session type</dt>
        <dd>{request.sessionType || 'free'}</dd>

        <dt>Sent on</dt>
        <dd>{formatDate(request.createdAt)}</dd>

        {request.scheduledAt || request.schedule ? (
          <>
            <dt>Live session</dt>
            <dd>{formatDate(request.scheduledAt || request.schedule)}</dd>
          </>
        ) : null}

        {request.expiresAt ? (
          <>
            <dt>Expires</dt>
            <dd>{formatDate(request.expiresAt)}</dd>
          </>
        ) : null}

        {request.meetingLink ? (
          <>
            <dt>Meeting</dt>
            <dd>
              <a href={request.meetingLink} target="_blank" rel="noreferrer">
                Join video session
              </a>
            </dd>
          </>
        ) : null}
      </dl>

      {request.status === 'approved' && token ? (
        <SessionPanel
          entity={request}
          entityType="request"
          currentUserId={currentUserId}
          token={token}
          onUpdated={onSessionUpdate}
        />
      ) : null}

      {children ? <footer className="request-detail-actions">{children}</footer> : null}
    </section>
  )
}

export default RequestDetailPanel
