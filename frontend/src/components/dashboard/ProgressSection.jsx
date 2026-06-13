import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchDashboard, fetchCertificates } from '../../services/dashboardService'
import GamificationSection from './GamificationSection'

function ProgressSection() {
  const { token, user } = useAuthContext()
  const [progress, setProgress] = useState(null)
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const [dashRes, certRes] = await Promise.all([
        fetchDashboard(token),
        fetchCertificates(token),
      ])
      setProgress(dashRes.data.progress)
      setCertificates(certRes.data.certificates || [])
    } catch {
      setProgress(null)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="dashboard-page-stack">
      <SectionCard title="Your progress">
        {loading ? <p>Loading...</p> : null}
        {progress ? (
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-value">{progress.swapsCompleted}</span>
              <span className="stat-label">Swaps completed</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{progress.swapsActive}</span>
              <span className="stat-label">Active swaps</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{progress.coursesAsLearner}</span>
              <span className="stat-label">Courses as learner</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{progress.certificatesEarned}</span>
              <span className="stat-label">Certificates</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{user?.xp ?? progress.xp}</span>
              <span className="stat-label">XP points</span>
            </div>
            </div>
          ) : null}
      </SectionCard>

      <SectionCard title="Certificates">
        {certificates.length === 0 ? (
          <p className="helper-text">
            Complete a swap or paid course to earn a certificate of completion.
          </p>
        ) : (
          <ul className="explore-list">
            {certificates.map((c) => (
              <li key={c.id} className="explore-item">
                <strong>{c.skillName}</strong>
                <span>
                  {c.sourceType === 'paid' ? 'Paid course' : 'Skill swap'}
                  {c.learningLevel ? ` · ${c.learningLevel}` : ''}
                </span>
                <span className="helper-text">
                  Issued {new Date(c.issuedAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <GamificationSection />
    </div>
  )
}

export default ProgressSection
