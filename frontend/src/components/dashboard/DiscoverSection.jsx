import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { USER_CATEGORIES } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { fetchFeed } from '../../services/feedService'
import UserProfileModal from './UserProfileModal'
import { filterOthersSkills, isOwnTeachSkill } from '../../utils/skillHelpers'

function DiscoverSection({ onSelectSkillForSwap }) {
  const { token, user } = useAuthContext()
  const [trending, setTrending] = useState([])
  const [recommended, setRecommended] = useState([])
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [profileUserId, setProfileUserId] = useState(null)

  const loadFeed = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await fetchFeed(token)
      setTrending(response.data.trendingSkills || [])
      setRecommended(filterOthersSkills(response.data.recommendedSkills, user?.id))
      setRecent(filterOthersSkills(response.data.recentSkills, user?.id))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token, user?.id])

  useEffect(() => {
    loadFeed()
  }, [loadFeed])

  const handleProfileSkill = (skill) => {
    if (isOwnTeachSkill(skill, user?.id)) return
    setProfileUserId(null)
    onSelectSkillForSwap?.(skill)
  }

  return (
    <>
      <SectionCard title="Discover">
        <p className="helper-text">
          Trending skills on the platform and matches based on what you want to learn (add
          &quot;want&quot; skills under My Skills).
        </p>
        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading discover feed...</p> : null}

        {!loading && trending.length > 0 ? (
          <>
            <h3 className="subsection-title">Trending skills</h3>
            <ul className="tag-list">
              {trending.map((item) => (
                <li key={`${item.name}-${item.category}`} className="tag-chip">
                  {item.name} ({item.category}) · {item.offerCount} teachers
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {!loading && recommended.length > 0 ? (
          <>
            <h3 className="subsection-title">Recommended for you</h3>
            <ul className="explore-list">
              {recommended.map((skill) => (
                <li key={skill.id} className="explore-item">
                  <div className="explore-item-main">
                    <strong>{skill.name}</strong>
                    <span>
                      {skill.category} · {skill.level}
                    </span>
                    <span>
                      by {skill.user?.name} ({USER_CATEGORIES[skill.user?.category]})
                    </span>
                  </div>
                  <div className="explore-item-actions">
                    <button type="button" onClick={() => setProfileUserId(skill.user?.id)}>
                      View profile
                    </button>
                    {onSelectSkillForSwap && !isOwnTeachSkill(skill, user?.id) ? (
                      <button type="button" onClick={() => onSelectSkillForSwap(skill)}>
                        Send swap request
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {!loading && recommended.length === 0 ? (
          <p className="helper-text">
            Add skills you want to learn under My Skills to see personalized recommendations.
          </p>
        ) : null}

        {!loading && recent.length > 0 ? (
          <>
            <h3 className="subsection-title">Recently added</h3>
            <ul className="explore-list compact-list">
              {recent.map((skill) => (
                <li key={skill.id}>
                  <strong>{skill.name}</strong> by {skill.user?.name}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setProfileUserId(skill.user?.id)}
                  >
                    View profile
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </SectionCard>

      {profileUserId ? (
        <UserProfileModal
          userId={profileUserId}
          onClose={() => setProfileUserId(null)}
          onSelectSkill={handleProfileSkill}
        />
      ) : null}
    </>
  )
}

export default DiscoverSection
