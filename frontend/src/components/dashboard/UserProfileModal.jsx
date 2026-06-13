import { useEffect, useState } from 'react'
import { USER_CATEGORIES } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { fetchUserProfile } from '../../services/userService'

function UserProfileModal({ userId, onClose, onSelectSkill }) {
  const { token, user } = useAuthContext()
  const isOwnProfile = userId === user?.id
  const [profile, setProfile] = useState(null)
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token || !userId) return undefined

    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await fetchUserProfile(token, userId)
        if (!cancelled) {
          setProfile(response.data.user)
          setSkills(response.data.skills || [])
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [token, userId])

  if (!userId) return null

  const teachSkills = skills.filter((s) => s.type === 'have')
  const wantSkills = skills.filter((s) => s.type === 'want')

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="modal-panel"
        role="dialog"
        aria-labelledby="profile-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="request-detail-header">
          <h3 id="profile-modal-title">{profile?.name || 'User profile'}</h3>
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
        </header>

        {loading ? <p>Loading profile...</p> : null}
        {error ? <p className="error-text">{error}</p> : null}

        {profile ? (
          <>
            <p className="profile-line">
              <strong>Role:</strong> {USER_CATEGORIES[profile.category] || '—'}
            </p>
            <p className="profile-line">
              <strong>Rating:</strong> {profile.rating ?? 0} · <strong>XP:</strong>{' '}
              {profile.xp ?? 0}
            </p>
            {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}

            {isOwnProfile ? (
              <p className="helper-text">
                This is your profile. Other members will request your skills from Explore — you
                cannot send a swap request to yourself.
              </p>
            ) : null}

            {teachSkills.length > 0 ? (
              <>
                <h4 className="subsection-title">Can teach</h4>
                <ul className="skill-list">
                  {teachSkills.map((skill) => (
                    <li key={skill.id}>
                      <strong>{skill.name}</strong> — {skill.category}, {skill.level}
                      {onSelectSkill && !isOwnProfile ? (
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => onSelectSkill({ ...skill, user: profile })}
                        >
                          Request swap
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {wantSkills.length > 0 ? (
              <>
                <h4 className="subsection-title">Wants to learn</h4>
                <ul className="skill-list">
                  {wantSkills.map((skill) => (
                    <li key={skill.id}>
                      <strong>{skill.name}</strong> — {skill.category}, {skill.level}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  )
}

export default UserProfileModal
