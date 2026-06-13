import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import {
  completePaidBooking,
  createPaymentOrder,
  fetchMyBookings,
  verifyPayment,
} from '../../services/bookingService'
import SessionPanel from './SessionPanel'
import CourseModulesPanel from './CourseModulesPanel'

function PaidSessionsSection() {
  const { token, user } = useAuthContext()
  const [bookings, setBookings] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionId, setActionId] = useState(null)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await fetchMyBookings(token)
      setBookings(response.data.bookings || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const filtered = bookings.filter((b) => {
    if (filter === 'learning') return b.learnerId === user?.id
    if (filter === 'teaching') return b.teacherId === user?.id
    return true
  })

  const handlePay = async (booking) => {
    setActionId(booking.id)
    setError('')
    try {
      const orderRes = await createPaymentOrder(token, booking.id)
      if (orderRes.data.mockPayment) {
        await verifyPayment(token, booking.id, {
          razorpay_order_id: orderRes.data.orderId,
          razorpay_payment_id: `mock_${booking.id}`,
          razorpay_signature: 'mock_payment_ok',
        })
        await load()
        return
      }
      setError('Open payment from Explore → Book paid session for Razorpay checkout.')
    } catch (err) {
      setError(err.message)
    } finally {
      setActionId(null)
    }
  }

  const mergeBooking = (prev, updated) => {
    if (!updated) return prev
    return {
      ...prev,
      ...updated,
      learner: updated.learner || prev?.learner,
      teacher: updated.teacher || prev?.teacher,
      skill: updated.skill || prev?.skill,
    }
  }

  const applyBookingUpdate = (updated) => {
    if (!updated) return
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? mergeBooking(b, updated) : b)))
  }

  const handleComplete = async (id) => {
    setActionId(id)
    try {
      await completePaidBooking(token, id)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setActionId(null)
    }
  }

  const statusLabel = (b) => {
    if (b.status === 'demo' && b.isDemoActive) {
      return `Free demo — Module 1 open (${b.demoDaysRemaining} days left)`
    }
    if (b.status === 'payment_pending' || (b.canPayNow && b.status !== 'paid')) {
      return 'Payment pending'
    }
    return b.status
  }

  return (
    <SectionCard title="Paid sessions">
      <p className="helper-text">
        Paid learning includes a <strong>10-day free demo</strong>: Module 1 is open from day one.
        After 10 days, if you have not paid, joining sessions shows <strong>payment pending</strong>.
        Remaining modules unlock after payment.
      </p>

      <div className="request-filter-tabs">
        <button
          type="button"
          className={filter === 'all' ? 'tab-active' : ''}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          type="button"
          className={filter === 'learning' ? 'tab-active' : ''}
          onClick={() => setFilter('learning')}
        >
          I am learning
        </button>
        <button
          type="button"
          className={filter === 'teaching' ? 'tab-active' : ''}
          onClick={() => setFilter('teaching')}
        >
          I am teaching
        </button>
      </div>

      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p>Loading...</p> : null}

      {!loading && filtered.length === 0 ? (
        <p className="helper-text">
          No paid bookings yet. Book from Explore, or enable paid teaching under My Skills.
        </p>
      ) : null}

      <ul className="explore-list">
        {filtered.map((b) => {
          const isLearner = b.learnerId === user?.id
          const other = isLearner ? b.teacher : b.learner
          const busy = actionId === b.id
          return (
            <li key={b.id} className="explore-item">
              <div className="explore-item-main">
                <strong>{b.skillName}</strong>
                <span>
                  {b.learningLevel ? `${b.learningLevel} track · ` : ''}₹{Number(b.price)}/session ·{' '}
                  {statusLabel(b)}
                </span>
                <span>
                  with {other?.name} · demo ends {new Date(b.demoEndsAt).toLocaleDateString()}
                </span>
              </div>
              {['demo', 'payment_pending', 'paid'].includes(b.status) ? (
                <>
                  <CourseModulesPanel
                    booking={b}
                    token={token}
                    isLearner={isLearner}
                    onUpdated={applyBookingUpdate}
                  />
                  <SessionPanel
                    entity={b}
                    entityType="booking"
                    currentUserId={user?.id}
                    token={token}
                    onUpdated={applyBookingUpdate}
                  />
                </>
              ) : null}
              <div className="explore-item-actions">
                {b.canPayNow && b.status !== 'paid' && b.status !== 'completed' ? (
                  <button type="button" disabled={busy} onClick={() => handlePay(b)}>
                    {busy ? '...' : `Pay ₹${b.price}`}
                  </button>
                ) : null}
                {b.status === 'paid' ? (
                  <button type="button" disabled={busy} onClick={() => handleComplete(b.id)}>
                    Mark complete
                  </button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </SectionCard>
  )
}

export default PaidSessionsSection
