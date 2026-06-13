import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuthContext } from '../../context/AuthContext'
import { useRequestNotifications } from '../../context/RequestNotificationsContext'
import {
  approveRequest,
  completeRequest,
  fetchRequestById,
  fetchRequests,
  rejectRequest,
} from '../../services/requestService'
import { formatRelativeTime, profileInitial } from '../../utils/formatters'
import RequestDetailPanel from './RequestDetailPanel'

function statusLabel(status) {
  const map = {
    pending: 'Pending',
    approved: 'Accepted',
    rejected: 'Rejected',
    completed: 'Completed',
  }
  return map[status] || status
}

function RequestsSection({ initialRequestId, onRequestOpened }) {
  const { token, user } = useAuthContext()
  const { refreshNotifications } = useRequestNotifications()
  const [requests, setRequests] = useState([])
  const [filter, setFilter] = useState('incoming')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(initialRequestId || null)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [actionId, setActionId] = useState(null)
  const [approveScheduleAt, setApproveScheduleAt] = useState('')

  const mergeRequest = (prev, updated) => {
    if (!updated) return prev
    return {
      ...prev,
      ...updated,
      sender: updated.sender || prev?.sender,
      receiver: updated.receiver || prev?.receiver,
    }
  }

  const applyRequestUpdate = (updated) => {
    if (!updated) return
    setSelectedRequest((prev) => (prev?.id === updated.id ? mergeRequest(prev, updated) : prev))
    setRequests((prev) =>
      prev.map((r) => (r.id === updated.id ? mergeRequest(r, updated) : r)),
    )
  }

  const loadRequests = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await fetchRequests(token)
      setRequests(response.data.requests || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  const loadDetail = useCallback(
    async (id) => {
      if (!token || !id) {
        setSelectedRequest(null)
        return
      }
      setDetailLoading(true)
      try {
        const response = await fetchRequestById(token, id)
        setSelectedRequest(response.data.request)
      } catch (err) {
        setError(err.message)
      } finally {
        setDetailLoading(false)
      }
    },
    [token],
  )

  useEffect(() => {
    if (initialRequestId && selectedRequest?.id === initialRequestId) {
      onRequestOpened?.()
    }
  }, [initialRequestId, selectedRequest?.id, onRequestOpened])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  useEffect(() => {
    if (initialRequestId) {
      setSelectedId(initialRequestId)
      setFilter('incoming')
    }
  }, [initialRequestId])

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId)
    } else {
      setSelectedRequest(null)
    }
  }, [selectedId, loadDetail])

  const incoming = requests.filter(
    (r) => r.receiverId === user?.id && r.status === 'pending',
  )
  const outgoing = requests.filter((r) => r.senderId === user?.id)

  const listForFilter = useMemo(() => {
    let list =
      filter === 'incoming'
        ? requests.filter((r) => r.receiverId === user?.id)
        : filter === 'outgoing'
          ? outgoing
          : requests
    if (statusFilter !== 'all') {
      list = list.filter((r) => r.status === statusFilter)
    }
    return list
  }, [filter, statusFilter, requests, outgoing, user?.id])

  const runAction = async (action, successMessage) => {
    if (actionId) return
    setActionId(selectedId)
    setError('')
    setSuccess('')
    try {
      const response = await action()
      applyRequestUpdate(response?.data?.request)
      setSuccess(successMessage || 'Updated successfully.')
      await refreshNotifications()
    } catch (err) {
      setError(err.message)
    } finally {
      setActionId(null)
    }
  }

  const busy = actionId === selectedId
  const isReceiver = selectedRequest?.receiverId === user?.id

  return (
    <div className="requests-page">
      <div className="requests-toolbar">
        <div className="request-filter-tabs request-filter-tabs--pill">
          <button
            type="button"
            className={filter === 'incoming' ? 'tab-active' : ''}
            onClick={() => setFilter('incoming')}
          >
            Incoming {incoming.length > 0 ? `(${incoming.length})` : ''}
          </button>
          <button
            type="button"
            className={filter === 'outgoing' ? 'tab-active' : ''}
            onClick={() => setFilter('outgoing')}
          >
            Sent by me
          </button>
          <button
            type="button"
            className={filter === 'all' ? 'tab-active' : ''}
            onClick={() => setFilter('all')}
          >
            All
          </button>
        </div>
        <label className="requests-status-filter">
          <span className="visually-hidden">Filter by status</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      </div>

      {incoming.length > 0 ? (
        <p className="notification-banner">
          You have {incoming.length} new swap request{incoming.length > 1 ? 's' : ''} waiting for
          your response.
        </p>
      ) : null}

      {success ? <p className="success-text">{success}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      <div className="requests-page-grid">
        <div className="requests-main">
          {loading ? <p className="helper-text">Loading requests...</p> : null}
          {!loading && listForFilter.length === 0 ? (
            <div className="empty-state-card">
              <p>No requests in this view.</p>
            </div>
          ) : null}

          <ul className="swap-request-cards">
            {listForFilter.map((req) => {
              const isIn = req.receiverId === user?.id
              const other = isIn ? req.sender : req.receiver
              const offerText =
                req.message?.trim() ||
                (isIn ? 'See message for their offer' : 'Your message was sent with this request')
              return (
                <li key={req.id}>
                  <article
                    className={`swap-request-card ${selectedId === req.id ? 'is-selected' : ''}`}
                  >
                    <div className="swap-request-card-user">
                      <span className="swap-request-avatar">
                        {other?.profilePhoto ? (
                          <img src={other.profilePhoto} alt="" />
                        ) : (
                          profileInitial(other?.name)
                        )}
                      </span>
                      <div>
                        <p className="swap-request-name">
                          <strong>{other?.name || 'User'}</strong>
                          {Number(other?.rating) > 0 ? (
                            <span className="verified-badge" title="Rated member">
                              ✓
                            </span>
                          ) : null}
                        </p>
                        <p className="swap-request-summary">
                          {isIn
                            ? `Wants to learn ${req.skill} from you`
                            : `You asked to learn ${req.skill}`}
                        </p>
                        <p className="swap-request-meta">
                          {formatRelativeTime(req.createdAt)}
                          {other?.rating != null ? (
                            <>
                              {' '}
                              · ★ {Number(other.rating).toFixed(1)}
                            </>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    <div className="swap-request-skills">
                      <div className="skill-pill skill-pill--learn">
                        <span className="skill-pill-label">They want to learn</span>
                        <strong>{req.skill}</strong>
                      </div>
                      <span className="swap-arrow" aria-hidden="true">
                        ⇄
                      </span>
                      <div className="skill-pill skill-pill--teach">
                        <span className="skill-pill-label">They will teach</span>
                        <strong>{offerText.length > 40 ? `${offerText.slice(0, 40)}…` : offerText}</strong>
                      </div>
                    </div>

                    <div className="swap-request-card-actions">
                      <span className={`request-status-badge status-${req.status}`}>
                        {statusLabel(req.status)}
                      </span>
                      <button
                        type="button"
                        className="btn-view-request"
                        onClick={() => setSelectedId(selectedId === req.id ? null : req.id)}
                      >
                        {selectedId === req.id ? 'Hide' : 'View'}
                      </button>
                    </div>
                  </article>

                  {selectedId === req.id ? (
                    <div className="swap-request-detail-wrap">
                      {detailLoading ? <p>Loading details...</p> : null}
                      <RequestDetailPanel
                        request={selectedRequest}
                        currentUserId={user?.id}
                        token={token}
                        onSessionUpdate={applyRequestUpdate}
                        onClose={() => setSelectedId(null)}
                      >
                        {selectedRequest && isReceiver && selectedRequest.status === 'pending' ? (
                          <div className="inline-actions approve-actions">
                            <label className="session-approve-schedule">
                              Live session time (optional)
                              <input
                                type="datetime-local"
                                value={approveScheduleAt}
                                onChange={(e) => setApproveScheduleAt(e.target.value)}
                                disabled={busy}
                              />
                            </label>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () =>
                                    approveRequest(
                                      token,
                                      selectedRequest.id,
                                      approveScheduleAt
                                        ? {
                                            scheduledAt: new Date(approveScheduleAt).toISOString(),
                                          }
                                        : {},
                                    ),
                                  'Request approved.',
                                )
                              }
                            >
                              {busy ? 'Approving...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              className="secondary-btn"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => rejectRequest(token, selectedRequest.id),
                                  'Request rejected.',
                                )
                              }
                            >
                              {busy ? 'Rejecting...' : 'Reject'}
                            </button>
                          </div>
                        ) : null}
                        {selectedRequest?.status === 'approved' ? (
                          <div className="inline-actions">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => completeRequest(token, selectedRequest.id),
                                  'Session marked as completed.',
                                )
                              }
                            >
                              {busy ? 'Saving...' : 'Mark session complete'}
                            </button>
                          </div>
                        ) : null}
                      </RequestDetailPanel>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>

          {!loading && listForFilter.length > 0 ? (
            <button type="button" className="load-more-btn" onClick={loadRequests}>
              Load more requests ↓
            </button>
          ) : null}
        </div>

        <aside className="requests-tips-card">
          <h3>
            <span aria-hidden="true">💡</span> Tips
          </h3>
          <p>Respond quickly to pending requests to improve your trust score and earn more XP.</p>
          <p>Approve only when you can commit to a live session at the scheduled time.</p>
        </aside>
      </div>
    </div>
  )
}

export default RequestsSection
