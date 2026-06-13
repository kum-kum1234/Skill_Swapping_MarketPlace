import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchDashboard } from '../../services/dashboardService'

function TutorEarningsSection() {
  const { token } = useAuthContext()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const res = await fetchDashboard(token)
      setData(res.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const earnings = data?.tutorEarnings

  return (
    <SectionCard title="Earnings dashboard">
      <p className="helper-text">Revenue from paid sessions (Razorpay / mock payments).</p>
      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p>Loading...</p> : null}
      {earnings ? (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">₹{earnings.totalRevenue}</span>
            <span className="stat-label">Total revenue</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{earnings.totalStudents}</span>
            <span className="stat-label">Students</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{earnings.paidSessions}</span>
            <span className="stat-label">Paid sessions</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{earnings.activeBookings}</span>
            <span className="stat-label">Active bookings</span>
          </div>
        </div>
      ) : (
        <p className="helper-text">Switch to Tutor role and receive paid bookings to see earnings.</p>
      )}
    </SectionCard>
  )
}

export default TutorEarningsSection
