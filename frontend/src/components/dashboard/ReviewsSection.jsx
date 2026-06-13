import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { createReview, fetchMyReviews } from '../../services/reviewService'
import { fetchRequests } from '../../services/requestService'
import { fetchMyBookings } from '../../services/bookingService'

function ReviewsSection() {
  const { token, user } = useAuthContext()
  const [reviews, setReviews] = useState([])
  const [completedRequests, setCompletedRequests] = useState({ list: [], given: [] })
  const [reviewTarget, setReviewTarget] = useState('')
  const [completedBookings, setCompletedBookings] = useState({ list: [], given: [] })
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const [receivedRes, givenRes, requestsRes, bookingsRes] = await Promise.all([
        fetchMyReviews(token, 'received'),
        fetchMyReviews(token, 'given'),
        fetchRequests(token),
        fetchMyBookings(token),
      ])
      setReviews(receivedRes.data.reviews || [])
      const given = givenRes.data.reviews || []
      const completed = (requestsRes.data.requests || []).filter((r) => r.status === 'completed')
      setCompletedRequests({ list: completed, given })
      const bookings = (bookingsRes.data.bookings || []).filter((b) => b.status === 'completed')
      setCompletedBookings({ list: bookings, given })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSubmitReview = async (event) => {
    event.preventDefault()
    if (!reviewTarget) return
    const [kind, id] = reviewTarget.split(':')
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = {
        rating: Number(rating),
        comment: comment.trim() || undefined,
      }
      if (kind === 'swap') payload.requestId = id
      else payload.bookingId = id
      await createReview(token, payload)
      setComment('')
      setReviewTarget('')
      setSuccess('Review submitted. Thank you!')
      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const reviewedRequestIds = new Set(
    completedRequests.given.filter((r) => r.requestId).map((r) => r.requestId),
  )
  const reviewedBookingIds = new Set(
    completedBookings.given.filter((r) => r.bookingId).map((r) => r.bookingId),
  )
  const pendingSwap = completedRequests.list.filter((r) => !reviewedRequestIds.has(r.id))
  const pendingPaid = completedBookings.list.filter((b) => !reviewedBookingIds.has(b.id))
  const pendingReview = [...pendingSwap, ...pendingPaid]

  return (
    <div className="dashboard-grid">
      <SectionCard title="Leave a review">
        <p className="helper-text">
          After a completed swap or paid session, rate your partner or tutor (comment optional, min
          10 chars if used).
        </p>
        {loading ? <p>Loading...</p> : null}
        {!loading && pendingReview.length === 0 ? (
          <p className="helper-text">No completed sessions waiting for your review.</p>
        ) : null}
        {pendingReview.length > 0 ? (
          <form className="auth-form dashboard-form" onSubmit={handleSubmitReview}>
            <label>
              Completed session
              <select
                value={reviewTarget}
                onChange={(e) => setReviewTarget(e.target.value)}
                required
              >
                <option value="">Select a session</option>
                {pendingSwap.map((req) => {
                  const other = req.senderId === user?.id ? req.receiver : req.sender
                  return (
                    <option key={`swap-${req.id}`} value={`swap:${req.id}`}>
                      [Swap] {req.skill} with {other?.name}
                    </option>
                  )
                })}
                {pendingPaid.map((b) => {
                  const other = b.learnerId === user?.id ? b.teacher : b.learner
                  return (
                    <option key={`paid-${b.id}`} value={`paid:${b.id}`}>
                      [Paid] {b.skillName} with {other?.name}
                    </option>
                  )
                })}
              </select>
            </label>
            <label>
              Rating (0.5 – 5)
              <input
                type="number"
                min="0.5"
                max="5"
                step="0.5"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                required
              />
            </label>
            <label>
              Comment (optional)
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how the session went (min 10 characters if provided)"
              />
            </label>
            {success ? <p className="success-text">{success}</p> : null}
            {error ? <p className="error-text">{error}</p> : null}
            <button type="submit" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit review'}
            </button>
          </form>
        ) : null}
      </SectionCard>

      <SectionCard title="Reviews about you">
        {!loading && reviews.length === 0 ? (
          <p className="helper-text">No reviews yet.</p>
        ) : null}
        <ul className="skill-list">
          {reviews.map((review) => (
            <li key={review.id}>
              <strong>{review.rating} / 5</strong> from {review.reviewer?.name}
              {review.comment ? <p className="helper-text">{review.comment}</p> : null}
              {review.request?.skill ? (
                <p className="helper-text">Skill: {review.request.skill}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  )
}

export default ReviewsSection
