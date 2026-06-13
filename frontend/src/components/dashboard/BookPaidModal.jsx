import { useEffect, useState } from 'react'
import { parseLevelPlans } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import {
  bookPaidSession,
  createPaymentOrder,
  fetchPaymentConfig,
  verifyPayment,
} from '../../services/bookingService'

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

function BookPaidModal({ skill, initialTrack, initialPlan, onClose, onBooked }) {
  const { token, user } = useAuthContext()
  const plans = parseLevelPlans(skill.levelPlans)
  const [learningLevel, setLearningLevel] = useState(initialTrack || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [config, setConfig] = useState({ demoDays: 10, razorpayEnabled: false })
  const [booking, setBooking] = useState(null)
  const [paying, setPaying] = useState(false)

  const selectedPlan = learningLevel && plans ? plans[learningLevel] : initialPlan
  const sessionPrice = selectedPlan?.price ?? skill.minPaidPrice ?? skill.price

  useEffect(() => {
    if (!token) return
    fetchPaymentConfig(token)
      .then((res) => setConfig(res.data))
      .catch(() => {})
  }, [token])

  useEffect(() => {
    if (initialTrack) setLearningLevel(initialTrack)
  }, [initialTrack])

  const handleStartDemo = async (event) => {
    event.preventDefault()
    if (!learningLevel) {
      setError('Select Beginner, Intermediate, or Advanced')
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await bookPaidSession(token, {
        skillId: skill.id,
        learningLevel,
        message: message.trim() || undefined,
      })
      setBooking(response.data.booking)
      onBooked?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleProceedToPayment = async () => {
    if (!booking) return
    setPaying(true)
    setError('')
    try {
      const orderRes = await createPaymentOrder(token, booking.id)
      const { orderId, amount, currency, keyId, mockPayment } = orderRes.data

      if (mockPayment || !keyId) {
        await verifyPayment(token, booking.id, {
          razorpay_order_id: orderId,
          razorpay_payment_id: `mock_${booking.id}`,
          razorpay_signature: 'mock_payment_ok',
        })
        setBooking((prev) => ({ ...prev, status: 'paid' }))
        onBooked?.()
        return
      }

      const loaded = await loadRazorpayScript()
      if (!loaded) {
        throw new Error('Could not load Razorpay. Check your internet connection.')
      }

      const options = {
        key: keyId,
        amount,
        currency,
        name: 'Skill Swap Marketplace',
        description: `${skill.name} — ${booking.learningLevel || learningLevel}`,
        order_id: orderId,
        handler: async (response) => {
          try {
            await verifyPayment(token, booking.id, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            setBooking((prev) => ({ ...prev, status: 'paid' }))
            onBooked?.()
          } catch (verifyErr) {
            setError(verifyErr.message)
          } finally {
            setPaying(false)
          }
        },
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#2563eb' },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', () => {
        setError('Payment failed. Please try again.')
        setPaying(false)
      })
      rzp.open()
    } catch (err) {
      setError(err.message)
      setPaying(false)
    }
  }

  const demoEndLabel = booking?.demoEndsAt
    ? new Date(booking.demoEndsAt).toLocaleDateString()
    : null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="modal-panel modal-panel-wide"
        role="dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="request-detail-header">
          <h3>{skill.name} — paid learning</h3>
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
        </header>

        {!booking ? (
          <>
            <div className="demo-info-box">
              <strong>10-day free demo first</strong>
              <p className="helper-text">
                Module 1 opens immediately for {config.demoDays} days. You can complete one module
                during the demo. Other modules and full live access unlock after payment when the
                demo ends.
              </p>
            </div>

            {selectedPlan ? (
              <div className="track-card track-card-compact">
                <p className="price-highlight">₹{selectedPlan.price}/session — {learningLevel}</p>
                {selectedPlan.duration ? (
                  <p className="track-meta">
                    <strong>Duration:</strong> {selectedPlan.duration}
                  </p>
                ) : null}
                {selectedPlan.curriculum ? (
                  <p className="profile-bio">
                    <strong>Syllabus:</strong> {selectedPlan.curriculum}
                  </p>
                ) : null}
                {selectedPlan.practice ? (
                  <p className="profile-bio">
                    <strong>Practice:</strong> {selectedPlan.practice}
                  </p>
                ) : null}
                {selectedPlan.hasOnlineTest ? (
                  <span className="mode-badge mode-swap">Online tests included</span>
                ) : null}
              </div>
            ) : (
              <label>
                Learning level
                <select
                  value={learningLevel}
                  onChange={(e) => setLearningLevel(e.target.value)}
                  required
                >
                  <option value="">Select level</option>
                  {plans &&
                    Object.keys(plans).map((track) =>
                      plans[track]?.enabled && plans[track].price > 0 ? (
                        <option key={track} value={track}>
                          {track} — ₹{plans[track].price}/session
                        </option>
                      ) : null,
                    )}
                </select>
              </label>
            )}

            <form className="auth-form" onSubmit={handleStartDemo}>
              <label>
                Message to teacher (optional)
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Your goals for this level..."
                />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" disabled={loading || !learningLevel}>
                {loading
                  ? 'Starting demo...'
                  : `Start 10-day demo — ${learningLevel || 'select level'}`}
              </button>
            </form>
          </>
        ) : (
          <>
            {booking.status === 'paid' ? (
              <p className="success-text">
                Payment complete for <strong>{booking.learningLevel}</strong> track.
              </p>
            ) : (
              <>
                <p className="success-text">
                  Demo active for <strong>{booking.learningLevel}</strong> until {demoEndLabel}.
                </p>
                {booking.demoDaysRemaining > 0 ? (
                  <p className="helper-text">
                    {booking.demoDaysRemaining} day(s) left. Payment unlocks after demo so you
                    can verify teaching quality.
                  </p>
                ) : (
                  <p className="helper-text">Demo ended — you can pay to continue.</p>
                )}
                {booking.meetingLink && booking.canJoinSession !== false ? (
                  <p>
                    <a href={booking.meetingLink} target="_blank" rel="noreferrer">
                      Join demo session (video)
                    </a>
                  </p>
                ) : booking.joinBlockedMessage ? (
                  <p className="error-text">{booking.joinBlockedMessage}</p>
                ) : null}
                <button
                  type="button"
                  disabled={paying || !booking.canPayNow}
                  onClick={handleProceedToPayment}
                >
                  {paying
                    ? 'Processing...'
                    : booking.canPayNow
                      ? `Proceed to payment — ₹${booking.price}`
                      : `Payment after ${demoEndLabel}`}
                </button>
              </>
            )}
            {error ? <p className="error-text">{error}</p> : null}
          </>
        )}
      </section>
    </div>
  )
}

export default BookPaidModal
