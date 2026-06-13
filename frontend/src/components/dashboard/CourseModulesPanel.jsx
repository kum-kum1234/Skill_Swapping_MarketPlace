import { useState } from 'react'
import { completeCourseModule } from '../../services/bookingService'

function CourseModulesPanel({ booking, token, isLearner, onUpdated }) {
  const [busyIndex, setBusyIndex] = useState(null)
  const [error, setError] = useState('')

  if (!booking?.modules?.length) return null

  const handleComplete = async (mod) => {
    if (!isLearner || mod.completed || mod.locked) return
    setBusyIndex(mod.index)
    setError('')
    try {
      const res = await completeCourseModule(token, booking.id, mod.index)
      onUpdated?.(res.data.booking)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyIndex(null)
    }
  }

  return (
    <div className="course-modules-panel">
      <h5>Course modules</h5>
      {booking.isDemoActive && isLearner ? (
        <p className="helper-text demo-module-hint">
          <strong>10-day demo:</strong> Module 1 is open until{' '}
          {new Date(booking.demoEndsAt).toLocaleDateString()}. Complete one module during the demo;
          pay to unlock Modules 2+ and live sessions after demo ends.
        </p>
      ) : null}
      {booking.isPaymentPending && isLearner ? (
        <p className="error-text payment-pending-banner">
          {booking.joinBlockedMessage ||
            'Payment pending — your demo has ended. Pay to join sessions and unlock all modules.'}
        </p>
      ) : null}
      {error ? <p className="error-text">{error}</p> : null}
      <ul className="module-list">
        {booking.modules.map((mod) => (
          <li
            key={mod.index}
            className={`module-item ${mod.locked ? 'module-locked' : ''} ${mod.completed ? 'module-done' : ''}`}
          >
            <div className="module-item-head">
              <strong>
                {mod.title}
                {mod.completed ? ' ✓' : ''}
              </strong>
              {mod.locked ? <span className="module-lock-badge">Locked</span> : null}
            </div>
            {mod.content ? <p className="helper-text module-content">{mod.content}</p> : null}
            {mod.lockReason && mod.locked ? (
              <p className="helper-text module-lock-reason">{mod.lockReason}</p>
            ) : null}
            {isLearner && mod.accessible && !mod.completed ? (
              <button
                type="button"
                disabled={busyIndex === mod.index}
                onClick={() => handleComplete(mod)}
              >
                {busyIndex === mod.index ? 'Saving...' : 'Mark module complete'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default CourseModulesPanel
