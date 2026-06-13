import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchMyBookings } from '../../services/bookingService'
import { formatRelativeTime } from '../../utils/formatters'

function CertificatesPage() {
  const { token } = useAuthContext()
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedCertificate, setSelectedCertificate] = useState(null)

  const loadCertificates = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const res = await fetchMyBookings(token)
      const completed = (res.data.bookings || []).filter((b) => b.completed && b.certificateAvailable)
      setCertificates(completed)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadCertificates()
  }, [loadCertificates])

  const handleDownload = (cert) => {
    // In a real implementation, this would generate and download a PDF certificate
    alert(`Downloading certificate for ${cert.courseTitle}...`)
  }

  const handleShare = (cert) => {
    // In a real implementation, this would share the certificate on social media
    if (navigator.share) {
      navigator.share({
        title: `My Certificate - ${cert.courseTitle}`,
        text: `I completed ${cert.courseTitle} on Skill Swap Marketplace!`,
        url: window.location.href,
      })
    } else {
      alert('Share functionality not supported on this browser')
    }
  }

  return (
    <div className="dashboard-page-stack">
      <SectionCard title="My Certificates">
        <p className="helper-text">
          View and download your course completion certificates. Share your achievements!
        </p>
        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading...</p> : null}
      </SectionCard>

      {!loading && certificates.length === 0 ? (
        <SectionCard title="No Certificates Yet">
          <p className="helper-text">
            Complete courses to earn certificates. Keep learning to unlock your achievements!
          </p>
        </SectionCard>
      ) : null}

      {certificates.length > 0 ? (
        <div className="certificates-grid">
          {certificates.map((cert) => (
            <div key={cert.id} className="certificate-card">
              <div className="certificate-header">
                <div className="certificate-icon">🎓</div>
                <h3 className="certificate-title">Certificate of Completion</h3>
              </div>
              <div className="certificate-body">
                <h4 className="certificate-course-title">{cert.courseTitle}</h4>
                <p className="certificate-recipient">
                  This certifies that <strong>{cert.tutor?.name || 'Student'}</strong>
                </p>
                <p className="certificate-achievement">
                  has successfully completed the <strong>{cert.level}</strong> level course
                </p>
                <div className="certificate-meta">
                  <span className="certificate-date">
                    Completed: {formatRelativeTime(cert.completedAt)}
                  </span>
                  <span className="certificate-xp">+{cert.xpEarned || 100} XP earned</span>
                </div>
              </div>
              <div className="certificate-footer">
                <div className="certificate-badge">
                  <span className="badge-icon">⭐</span>
                  <span className="badge-text">Achievement Unlocked</span>
                </div>
                <div className="certificate-actions">
                  <button
                    type="button"
                    className="action-btn primary"
                    onClick={() => handleDownload(cert)}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className="action-btn secondary"
                    onClick={() => handleShare(cert)}
                  >
                    Share
                  </button>
                  <button
                    type="button"
                    className="action-btn secondary"
                    onClick={() => setSelectedCertificate(cert)}
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {selectedCertificate ? (
        <SectionCard title="Certificate Details">
          <div className="certificate-detail-view">
            <div className="certificate-detail-header">
              <div className="certificate-detail-icon">🎓</div>
              <div>
                <h3 className="certificate-detail-title">
                  Certificate of Completion - {selectedCertificate.courseTitle}
                </h3>
                <p className="certificate-detail-level">{selectedCertificate.level} Level</p>
              </div>
            </div>
            <div className="certificate-detail-info">
              <div className="detail-row">
                <strong>Course:</strong>
                <span>{selectedCertificate.courseTitle}</span>
              </div>
              <div className="detail-row">
                <strong>Tutor:</strong>
                <span>{selectedCertificate.tutor?.name}</span>
              </div>
              <div className="detail-row">
                <strong>Completed On:</strong>
                <span>{formatRelativeTime(selectedCertificate.completedAt)}</span>
              </div>
              <div className="detail-row">
                <strong>XP Earned:</strong>
                <span>+{selectedCertificate.xpEarned || 100} XP</span>
              </div>
              <div className="detail-row">
                <strong>Modules Completed:</strong>
                <span>
                  {selectedCertificate.modules?.filter((m) => m.completed).length || 0}/
                  {selectedCertificate.modules?.length || 0}
                </span>
              </div>
              <div className="detail-row">
                <strong>Quiz Score:</strong>
                <span>{selectedCertificate.quizScore || 0}%</span>
              </div>
            </div>
            <div className="certificate-detail-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleDownload(selectedCertificate)}
              >
                Download Certificate
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setSelectedCertificate(null)}
              >
                Close
              </button>
            </div>
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}

export default CertificatesPage
