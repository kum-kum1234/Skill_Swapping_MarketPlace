import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchMyBookings } from '../../services/bookingService'
import { formatRelativeTime } from '../../utils/formatters'
import CourseModulesPanel from './CourseModulesPanel'

function MyLearningPage() {
  const { token, user } = useAuthContext()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedBooking, setSelectedBooking] = useState(null)

  const loadBookings = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const res = await fetchMyBookings(token)
      setBookings(res.data.bookings || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  const activeCourses = bookings.filter((b) => !b.completed)
  const completedCourses = bookings.filter((b) => b.completed)

  const calculateProgress = (booking) => {
    if (!booking.modules?.length) return 0
    const completed = booking.modules.filter((m) => m.completed).length
    return Math.round((completed / booking.modules.length) * 100)
  }

  return (
    <div className="dashboard-page-stack">
      <SectionCard title="My Learning">
        <p className="helper-text">Track your course progress, assignments, and certificates.</p>
        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading...</p> : null}
      </SectionCard>

      {activeCourses.length > 0 ? (
        <SectionCard title="Active Courses">
          <div className="active-courses-grid">
            {activeCourses.map((booking) => (
              <div key={booking.id} className="course-progress-card">
                <div className="course-progress-header">
                  <h3 className="course-progress-title">{booking.courseTitle}</h3>
                  <span className="course-progress-level">{booking.level}</span>
                </div>
                <div className="course-progress-tutor">
                  <span className="tutor-name">{booking.tutor?.name}</span>
                  <span className="tutor-role">Tutor</span>
                </div>
                <div className="course-progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${calculateProgress(booking)}%` }}>
                    <span className="progress-text">{calculateProgress(booking)}%</span>
                  </div>
                </div>
                <div className="course-progress-stats">
                  <span className="stat-item">
                    <strong>{booking.modules?.filter((m) => m.completed).length || 0}</strong>/{' '}
                    {booking.modules?.length || 0} modules
                  </span>
                  <span className="stat-item">
                    <strong>{booking.assignmentsCompleted || 0}</strong> assignments
                  </span>
                  <span className="stat-item">
                    <strong>{booking.quizScore || 0}%</strong> quiz score
                  </span>
                </div>
                <div className="course-progress-actions">
                  <button
                    type="button"
                    className="action-btn primary"
                    onClick={() => setSelectedBooking(booking)}
                  >
                    Continue Learning
                  </button>
                  {booking.upcomingSession ? (
                    <button type="button" className="action-btn secondary">
                      Join Live Session
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {completedCourses.length > 0 ? (
        <SectionCard title="Completed Courses">
          <div className="completed-courses-list">
            {completedCourses.map((booking) => (
              <div key={booking.id} className="completed-course-item">
                <div className="completed-course-info">
                  <h3 className="completed-course-title">{booking.courseTitle}</h3>
                  <span className="completed-course-date">
                    Completed {formatRelativeTime(booking.completedAt)}
                  </span>
                  <span className="completed-course-xp">+{booking.xpEarned || 100} XP earned</span>
                </div>
                {booking.certificateAvailable ? (
                  <button type="button" className="action-btn primary">
                    View Certificate
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {selectedBooking ? (
        <SectionCard title={selectedBooking.courseTitle}>
          <div className="course-detail-view">
            <div className="course-detail-meta">
              <span className="detail-meta-item">
                <strong>Tutor:</strong> {selectedBooking.tutor?.name}
              </span>
              <span className="detail-meta-item">
                <strong>Level:</strong> {selectedBooking.level}
              </span>
              <span className="detail-meta-item">
                <strong>Progress:</strong> {calculateProgress(selectedBooking)}%
              </span>
            </div>
            <CourseModulesPanel
              booking={selectedBooking}
              token={token}
              isLearner={user?.category === 3}
              onUpdated={(updatedBooking) => {
                setBookings((prev) =>
                  prev.map((b) => (b.id === updatedBooking.id ? updatedBooking : b))
                )
                setSelectedBooking(updatedBooking)
              }}
            />
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setSelectedBooking(null)}
            >
              Back to Courses
            </button>
          </div>
        </SectionCard>
      ) : null}

      {!loading && activeCourses.length === 0 && completedCourses.length === 0 ? (
        <SectionCard title="Start Learning">
          <p className="helper-text">
            You haven't enrolled in any courses yet. Explore the marketplace to find courses that
            interest you!
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => (window.location.href = '/dashboard?tab=explore')}
          >
            Explore Courses
          </button>
        </SectionCard>
      ) : null}
    </div>
  )
}

export default MyLearningPage
