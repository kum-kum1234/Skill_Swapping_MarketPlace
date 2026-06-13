import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { USER_CATEGORIES } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { fetchAchievements, fetchLeaderboard } from '../../services/gamificationService'

function GamificationSection() {
  const { token, user } = useAuthContext()
  const [achievements, setAchievements] = useState([])
  const [nextAchievements, setNextAchievements] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [rank, setRank] = useState(null)
  const [boardType, setBoardType] = useState('xp')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const [achRes, boardRes] = await Promise.all([
        fetchAchievements(token),
        fetchLeaderboard(token, boardType),
      ])
      setAchievements(achRes.data.achievements || [])
      setNextAchievements(achRes.data.nextAchievements || [])
      setLeaderboard(boardRes.data.leaderboard || [])
      setRank(boardRes.data.currentUserRank)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token, boardType])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <div className="dashboard-grid">
      <SectionCard title="Your progress">
        <p className="profile-line">
          <strong>XP:</strong> {user?.xp ?? 0}
        </p>
        <p className="profile-line">
          <strong>Rating:</strong> {user?.rating ?? 0}
        </p>
        {rank ? (
          <p className="profile-line">
            <strong>Your rank:</strong> #{rank}
          </p>
        ) : null}
        {loading ? <p>Loading...</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <h3 className="subsection-title">Unlocked badges</h3>
        {achievements.length === 0 ? (
          <p className="helper-text">Complete swaps and add skills to earn badges.</p>
        ) : (
          <ul className="skill-list">
            {achievements.map((a) => (
              <li key={a.id}>
                {a.icon} <strong>{a.badge}</strong> — {a.description} (+{a.xp} XP)
              </li>
            ))}
          </ul>
        )}
        {nextAchievements.length > 0 ? (
          <>
            <h3 className="subsection-title">Next up</h3>
            <ul className="skill-list">
              {nextAchievements.slice(0, 5).map((a) => (
                <li key={a.badge}>
                  {a.icon} {a.name} — {a.description}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </SectionCard>

      <SectionCard title="Leaderboard">
        <div className="filter-row">
          <select value={boardType} onChange={(e) => setBoardType(e.target.value)}>
            <option value="xp">By XP</option>
            <option value="rating">By rating</option>
          </select>
        </div>
        <ol className="leaderboard-list">
          {leaderboard.map((entry, index) => (
            <li key={entry.id}>
              <span className="rank">#{index + 1}</span>
              <span>
                <strong>{entry.name}</strong> — {USER_CATEGORIES[entry.category]}
              </span>
              <span>
                XP {entry.xp} · Rating {entry.rating}
              </span>
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  )
}

export default GamificationSection
