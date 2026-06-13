import { useCallback, useEffect, useRef, useState } from 'react'
import SectionCard from '../../components/common/SectionCard'
import { USER_CATEGORIES } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { fetchUserStats } from '../../services/userService'
import { profileInitial, trustScoreLabel } from '../../utils/formatters'

function ProfilePage() {
  const { user, token, updateUserProfile, loading } = useAuthContext()
  const [stats, setStats] = useState(null)
  const [bio, setBio] = useState(user?.bio || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isProfileExpanded, setIsProfileExpanded] = useState(true)
  const profileFormRef = useRef(null)

  const ratingDisplay = Number(user?.rating ?? 0).toFixed(2)

  const loadStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetchUserStats(token)
      setStats(response.data)
    } catch {
      setStats(null)
    }
  }, [token])

  useEffect(() => {
    setBio(user?.bio || '')
  }, [user])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await updateUserProfile({
        bio,
      })
      setMessage('Profile saved.')
      await loadStats()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="dashboard-page-stack">
      <SectionCard
        title="My Profile"
        action={
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setIsProfileExpanded(!isProfileExpanded)}
          >
            {isProfileExpanded ? 'Hide Details' : 'Show Details'}
          </button>
        }
      >
        {isProfileExpanded && (
          <>
            <div className="profile-summary">
              <div className="profile-avatar-lg">
                {user?.profilePhoto ? (
                  <img src={user.profilePhoto} alt="" />
                ) : (
                  profileInitial(user?.name)
                )}
              </div>
              <div className="profile-summary-details">
                <p className="profile-line">
                  <strong>Name:</strong> {user?.name || '—'}
                </p>
                <p className="profile-line">
                  <strong>Email:</strong> {user?.email || '—'}
                </p>
                <p className="profile-line">
                  <strong>Role:</strong> {USER_CATEGORIES[user?.category] || 'Learner'}
                </p>
                <p className="profile-line">
                  <strong>Bio:</strong>{' '}
                  {user?.bio ? (
                    <span className="profile-bio">{user.bio}</span>
                  ) : (
                    <span className="helper-text">Not set yet — add one below and save.</span>
                  )}
                </p>
              </div>
            </div>
            <div className="profile-badges">
              <span className="profile-badge profile-badge--xp">XP: {user?.xp ?? 0}</span>
              <span className="profile-badge profile-badge--rating">Rating: {ratingDisplay}</span>
              <span className="profile-badge profile-badge--trust">
                Trust Score: {trustScoreLabel(user, stats)}
              </span>
            </div>
          </>
        )}
      </SectionCard>

      <SectionCard
        title="Edit Profile"
        action={
          <button type="button" className="btn-ghost" onClick={() => profileFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            Scroll to form
          </button>
        }
      >
        <form
          ref={profileFormRef}
          id="complete-profile"
          className="auth-form dashboard-form"
          onSubmit={handleSaveProfile}
        >
          <div className="field-disabled">
            <label>
              Name
              <input type="text" readOnly value={user?.name || '—'} />
            </label>
          </div>
          <div className="field-disabled">
            <label>
              Email
              <input type="text" readOnly value={user?.email || '—'} />
            </label>
          </div>
          <div className="field-disabled">
            <label>
              Role
              <input type="text" readOnly value={USER_CATEGORIES[user?.category] || 'Learner'} />
            </label>
          </div>
          <p className="helper-text">
            Your name, email, and role are fixed at registration. Contact admin to request a change.
          </p>
          <label>
            Bio
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about yourself"
              rows={4}
            />
          </label>
          {message ? <p className="success-text">{message}</p> : null}
          {error ? <p className="error-text">{error}</p> : null}
          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            Save profile
          </button>
        </form>
      </SectionCard>
    </div>
  )
}

export default ProfilePage
