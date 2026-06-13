import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { SKILL_CATEGORIES, USER_CATEGORIES } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { exploreSkills } from '../../services/skillService'
import { sendRequest } from '../../services/requestService'
import { fetchRecommendations } from '../../services/feedService'
import { fetchCourses } from '../../services/courseService'
import UserProfileModal from './UserProfileModal'
import BookPaidModal from './BookPaidModal'
import SkillDetailModal from './SkillDetailModal'
import CourseDetailsPage from './CourseDetailsPage'
import { getEnabledTracks } from '../../constants/skillOptions'
import { addToWishlist } from '../../services/wishlistService'
import { filterOthersSkills, isOwnTeachSkill } from '../../utils/skillHelpers'

function ExploreSection({
  initialSwapSkill,
  initialSearchQuery = '',
  onSwapSkillConsumed,
  onRequestSent,
}) {
  const { token, user } = useAuthContext()
  const [skills, setSkills] = useState([])
  const [courses, setCourses] = useState([])
  const [recommended, setRecommended] = useState([])
  const [aiRecommendations, setAiRecommendations] = useState([])
  const [trendingCourses, setTrendingCourses] = useState([])
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState(initialSearchQuery)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [draftMessage, setDraftMessage] = useState('')
  const [swapSkill, setSwapSkill] = useState(null)
  const [profileUserId, setProfileUserId] = useState(null)
  const [paidSkill, setPaidSkill] = useState(null)
  const [paidTrack, setPaidTrack] = useState(null)
  const [detailSkill, setDetailSkill] = useState(null)
  const [sending, setSending] = useState(false)

  const isLearner = user?.category === 3
  const canSendRequests = !isLearner && user?.category !== 2
  const canWishlist = user?.category === 3
  const [levelFilter, setLevelFilter] = useState('')
  const [priceFilter, setPriceFilter] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [durationFilter, setDurationFilter] = useState('')
  const [languageFilter, setLanguageFilter] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [selectedCourse, setSelectedCourse] = useState(null)

  const handleWishlist = async (skillId) => {
    try {
      await addToWishlist(token, skillId)
      setSuccess('Saved to wishlist.')
    } catch (err) {
      setError(err.message)
    }
  }

  const openSwapForm = useCallback(
    (skill) => {
      if (isOwnTeachSkill(skill, user?.id)) {
        setError('This is your own skill. You can only send swap requests to other members.')
        setSuccess('')
        return
      }
      setSwapSkill(skill)
      setDraftMessage(`Hi ${skill.user?.name}, I would like to swap skills and learn ${skill.name}.`)
      setError('')
      setSuccess('')
    },
    [user?.id],
  )

  const loadExplore = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      if (isLearner) {
        const courseRes = await fetchCourses(token, {
          category: category || undefined,
          search: search || undefined,
          level: levelFilter || undefined,
          rating: ratingFilter || undefined,
          duration: durationFilter || undefined,
          price: priceFilter || undefined,
          language: languageFilter || undefined,
          sortBy: sortBy || undefined,
        })
        setCourses(courseRes.data.courses || [])

        // Fetch AI recommendations for learners
        try {
          const aiRecRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3002'}/api/feed/learner-recommendations`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          const aiRecData = await aiRecRes.json()
          if (aiRecData.success) {
            setAiRecommendations(aiRecData.data.recommendations || [])
          }
        } catch (err) {
          console.error('Failed to fetch AI recommendations:', err)
        }

        // Fetch trending courses for learners
        try {
          const trendingRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3002'}/api/feed/trending-courses`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          const trendingData = await trendingRes.json()
          if (trendingData.success) {
            setTrendingCourses(trendingData.data.trendingCourses || [])
          }
        } catch (err) {
          console.error('Failed to fetch trending courses:', err)
        }
      } else {
        const [exploreRes, recRes] = await Promise.all([
          exploreSkills(token, {
            category: category || undefined,
            search: search || undefined,
          }),
          fetchRecommendations(token).catch(() => ({ data: { recommendations: [] } })),
        ])
        setSkills(filterOthersSkills(exploreRes.data.skills, user?.id))
        setRecommended(filterOthersSkills(recRes.data.recommendations, user?.id))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token, category, search, levelFilter, ratingFilter, durationFilter, priceFilter, languageFilter, sortBy, user?.id, isLearner])

  useEffect(() => {
    loadExplore()
  }, [loadExplore])

  useEffect(() => {
    if (initialSearchQuery) {
      setSearch(initialSearchQuery)
    }
  }, [initialSearchQuery])

  useEffect(() => {
    if (initialSwapSkill) {
      openSwapForm(initialSwapSkill)
      onSwapSkillConsumed?.()
    }
  }, [initialSwapSkill, openSwapForm, onSwapSkillConsumed])

  const closeSwapForm = () => {
    setSwapSkill(null)
    setDraftMessage('')
  }

  const handleSendRequest = async (event) => {
    event.preventDefault()
    if (!swapSkill) return
    if (!canSendRequests) {
      setError('Tutors cannot send requests. Contact admin to change your role if needed.')
      return
    }
    setSending(true)
    setError('')
    setSuccess('')
    try {
      await sendRequest(token, {
        receiverId: swapSkill.user.id,
        skillId: swapSkill.id,
        message: draftMessage.trim(),
      })
      closeSwapForm()
      setSuccess(`Swap request sent to ${swapSkill.user?.name} for "${swapSkill.name}".`)
      onRequestSent?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <SectionCard title={isLearner ? 'Explore courses' : 'Explore skills'}>
        <p className="helper-text">
          {isLearner ? (
            <>Browse available courses and review pricing, levels, and tutor details.</>
          ) : (
            <>
              Find <strong>another member&apos;s</strong> skill you want to learn, then send a swap
              request. Your own teaching skills are not listed here — you cannot swap with yourself.
            </>
          )}
        </p>

        {!canSendRequests && !isLearner ? (
          <p className="helper-text">
            You are a Tutor (teach-only). Contact admin to change your role if you need to send
            requests.
          </p>
        ) : null}

        {recommended.length > 0 ? (
          <>
            <h3 className="subsection-title">Matches for your learning goals</h3>
            <ul className="explore-list compact-list">
              {recommended.slice(0, 5).map((skill) => (
                <li key={skill.id}>
                  <strong>{skill.name}</strong> by {skill.user?.name}
                  {!isOwnTeachSkill(skill, user?.id) ? (
                    <button type="button" className="link-btn" onClick={() => openSwapForm(skill)}>
                      Request swap
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {/* AI Recommendation Section for Learners */}
        {isLearner && aiRecommendations.length > 0 && (
          <SectionCard title="🤖 AI Recommendations">
            <p className="helper-text">Based on your interests and learning history</p>
            <ul className="explore-list courses-grid ai-recommendations-grid">
              {aiRecommendations.slice(0, 3).map((course) => (
                <li key={course.id} className="explore-item course-card ai-card">
                  {/* Course Thumbnail */}
                  <div className="course-thumbnail">
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt={course.courseTitle} />
                    ) : (
                      <div className="course-thumbnail-placeholder">
                        <span className="thumbnail-icon">📚</span>
                      </div>
                    )}
                    <span className="ai-badge">✨ AI Pick</span>
                  </div>

                  <div className="course-card-header">
                    <div className="course-tutor-info">
                      <div className="course-tutor-avatar">
                        {course.tutor?.profilePhoto ? (
                          <img src={course.tutor.profilePhoto} alt="" />
                        ) : (
                          <span>{course.tutor?.name?.charAt(0) || 'T'}</span>
                        )}
                      </div>
                      <div className="course-tutor-details">
                        <span className="tutor-name">{course.tutor?.name}</span>
                        <span className="tutor-role-badge">👨‍🏫 Tutor</span>
                      </div>
                    </div>
                    <div className="course-rating">
                      <span className="rating-stars">★★★★★</span>
                      <span className="rating-value">{course.tutor?.rating ?? 0}</span>
                    </div>
                  </div>

                  <h3 className="course-title">{course.courseTitle}</h3>
                  <div className="course-meta">
                    <span className="course-category">{course.category}</span>
                    <span className="course-level-badge">{course.levels?.[0]?.levelName || 'All Levels'}</span>
                  </div>

                  <div className="course-pricing">
                    {course.levels?.slice(0, 2).map((level, index) => (
                      <div key={index} className="price-tier">
                        <span className="tier-name">{level.levelName}</span>
                        <span className="tier-price">₹{level.price}</span>
                      </div>
                    ))}
                  </div>

                  <div className="course-actions">
                    <button
                      type="button"
                      className="action-btn primary"
                      onClick={() => setSelectedCourse(course)}
                    >
                      View Course
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        )}

        {/* Trending Skills Section for Learners */}
        {isLearner && trendingCourses.length > 0 && (
          <SectionCard title="🔥 Trending Skills">
            <p className="helper-text">Most popular skills this week</p>
            <ul className="explore-list courses-grid trending-courses-grid">
              {trendingCourses.slice(0, 4).map((course, index) => (
                <li key={course.id} className="explore-item course-card trending-card">
                  {/* Course Thumbnail */}
                  <div className="course-thumbnail">
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt={course.courseTitle} />
                    ) : (
                      <div className="course-thumbnail-placeholder">
                        <span className="thumbnail-icon">📚</span>
                      </div>
                    )}
                    <span className={`trend-badge trend-${index}`}>
                      {index === 0 ? '🔥 Hot' : index === 1 ? '📈 Rising' : index === 2 ? '⭐ Popular' : '🎯 Essential'}
                    </span>
                  </div>

                  <div className="course-card-header">
                    <div className="course-tutor-info">
                      <div className="course-tutor-avatar">
                        {course.tutor?.profilePhoto ? (
                          <img src={course.tutor.profilePhoto} alt="" />
                        ) : (
                          <span>{course.tutor?.name?.charAt(0) || 'T'}</span>
                        )}
                      </div>
                      <div className="course-tutor-details">
                        <span className="tutor-name">{course.tutor?.name}</span>
                        <span className="tutor-role-badge">👨‍🏫 Tutor</span>
                      </div>
                    </div>
                  </div>

                  <h3 className="course-title">{course.courseTitle}</h3>
                  <div className="course-meta">
                    <span className="course-category">{course.category}</span>
                    <span className="course-level-badge">{course.levels?.[0]?.levelName || 'All Levels'}</span>
                  </div>

                  <div className="course-stats">
                    <span className="stat-item enrollment-stat">
                      <strong>👥 {course.studentCount || 0}</strong> learners enrolled
                    </span>
                    <span className="stat-item">
                      <strong>📖 {course.levels?.length || 0}</strong> modules
                    </span>
                  </div>

                  <div className="course-pricing">
                    {course.levels?.slice(0, 2).map((level, idx) => (
                      <div key={idx} className="price-tier">
                        <span className="tier-name">{level.levelName}</span>
                        <span className="tier-price">₹{level.price}</span>
                      </div>
                    ))}
                  </div>

                  <div className="course-actions">
                    <button
                      type="button"
                      className="action-btn primary"
                      onClick={() => setSelectedCourse(course)}
                    >
                      View Course
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        )}

        <div className="filter-row">
          <input
            type="search"
            placeholder={isLearner ? 'Search by course title, tutor name, or category' : 'Search skill name, tutor name, or category'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="filter-select">
            <option value="">All categories</option>
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button type="button" onClick={loadExplore} className="search-btn">
            🔍 Search
          </button>
        </div>

        {success ? <p className="success-text">{success}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading...</p> : null}

        {!loading && isLearner && courses.length === 0 ? (
          <p className="helper-text">
            No courses found yet. Check back after tutors add new course content.
          </p>
        ) : null}
        {!loading && !isLearner && skills.length === 0 ? (
          <p className="helper-text">No skills to explore yet. Check back when others add skills.</p>
        ) : null}

        {swapSkill ? (
          <form className="swap-request-form" onSubmit={handleSendRequest}>
            <h3 className="subsection-title">Send swap request</h3>
            <p>
              You are requesting to learn <strong>{swapSkill.name}</strong> ({swapSkill.category},{' '}
              {swapSkill.level}) from <strong>{swapSkill.user?.name}</strong>.
            </p>
            {swapSkill.user?.bio ? (
              <p className="helper-text">About them: {swapSkill.user.bio}</p>
            ) : null}
            <label>
              Your message
              <textarea
                rows={3}
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                required
                minLength={5}
              />
            </label>
            <div className="inline-actions">
              <button type="submit" disabled={sending}>
                {sending ? 'Sending...' : 'Send swap request'}
              </button>
              <button type="button" className="secondary-btn" onClick={closeSwapForm}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {isLearner ? (
          <>
            {/* Filters */}
            <div className="course-filters-row">
              <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="filter-select">
                <option value="">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} className="filter-select">
                <option value="">All Prices</option>
                <option value="free">Free Swap</option>
                <option value="paid">Paid</option>
              </select>
              <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="filter-select">
                <option value="">All Ratings</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4">4+ Stars</option>
              </select>
              <select value={durationFilter} onChange={(e) => setDurationFilter(e.target.value)} className="filter-select">
                <option value="">All Durations</option>
                <option value="short">Short (&lt; 10 hours)</option>
                <option value="medium">Medium (10-30 hours)</option>
                <option value="long">Long (30+ hours)</option>
              </select>
              <select value={languageFilter} onChange={(e) => setLanguageFilter(e.target.value)} className="filter-select">
                <option value="">All Languages</option>
                <option value="english">English</option>
                <option value="hindi">Hindi</option>
                <option value="spanish">Spanish</option>
              </select>
              <button 
                type="button" 
                className={`filter-btn ${sortBy === 'rating' ? 'active' : ''}`}
                onClick={() => setSortBy('rating')}
              >
                Top Rated
              </button>
              <button 
                type="button" 
                className={`filter-btn ${sortBy === 'popular' ? 'active' : ''}`}
                onClick={() => setSortBy('popular')}
              >
                Popular
              </button>
              <button 
                type="button" 
                className={`filter-btn ${sortBy === 'newest' ? 'active' : ''}`}
                onClick={() => setSortBy('newest')}
              >
                Newest
              </button>
            </div>

            {/* Course Cards Grid */}
            <ul className="explore-list courses-grid">
              {courses.map((course) => (
                <li key={course.id} className="explore-item course-card">
                  {/* Course Thumbnail */}
                  <div className="course-thumbnail">
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt={course.courseTitle} />
                    ) : (
                      <div className="course-thumbnail-placeholder">
                        <span className="thumbnail-icon">📚</span>
                      </div>
                    )}
                    {course.hasDemo && (
                      <span className="demo-badge-overlay">5-Day Demo</span>
                    )}
                    {/* Additional badges */}
                    {course.isBestseller && (
                      <span className="bestseller-badge">⭐ Bestseller</span>
                    )}
                    {course.isNew && (
                      <span className="new-badge">🆕 New</span>
                    )}
                  </div>

                  <div className="course-card-header">
                    <div className="course-tutor-info">
                      <div className="course-tutor-avatar">
                        {course.tutor?.profilePhoto ? (
                          <img src={course.tutor.profilePhoto} alt="" />
                        ) : (
                          <span>{course.tutor?.name?.charAt(0) || 'T'}</span>
                        )}
                      </div>
                      <div className="course-tutor-details">
                        <span className="tutor-name">{course.tutor?.name}</span>
                        <div className="tutor-info-row">
                          <span className="tutor-role-badge">👨‍🏫 Tutor</span>
                          <span>⭐ {course.tutor?.rating ?? 0}</span>
                          <span>{course.studentCount || 0} learners</span>
                          {course.tutor?.xp && (
                            <span className="tutor-xp-badge">⚡ {course.tutor.xp} XP</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <h3 className="course-title">{course.courseTitle}</h3>
                  <div className="course-meta">
                    <span className="course-category">{course.category}</span>
                    <span className="course-level-badge">{course.levels?.[0]?.levelName || 'All Levels'}</span>
                    <span className="course-duration">⏱ {course.levels?.[0]?.duration || 'Self-paced'}</span>
                    {course.language && (
                      <span className="course-language">🌐 {course.language}</span>
                    )}
                  </div>

                  {course.description ? (
                    <p className="course-description">{course.description}</p>
                  ) : null}

                  <div className="course-stats">
                    <span className="stat-item">
                      <strong>👥 {course.studentCount || 0}</strong> learners
                    </span>
                    <span className="stat-item">
                      <strong>📖 {course.levels?.length || 0}</strong> modules
                    </span>
                    <span className="stat-item">
                      <strong>⏱ {course.totalDuration || 'Self-paced'}</strong>
                    </span>
                  </div>

                  <div className="course-tags">
                    {(course.tags || []).slice(0, 3).map((tag, index) => (
                      <span key={index} className="course-tag">{tag}</span>
                    ))}
                  </div>

                  <div className="course-pricing">
                    {course.levels?.slice(0, 3).map((level, index) => (
                      <div key={index} className="price-tier">
                        <span className="tier-name">{level.levelName}</span>
                        <span className="tier-price">₹{level.price}</span>
                      </div>
                    ))}
                  </div>

                  <div className="course-actions">
                    <button
                      type="button"
                      className="action-btn secondary"
                      onClick={() => setSelectedCourse(course)}
                    >
                      View Course
                    </button>
                    {canWishlist && (
                      <button
                        type="button"
                        className="action-btn secondary"
                        onClick={() => handleWishlist(course.id)}
                      >
                        ❤️ Save
                      </button>
                    )}
                    {course.hasDemo ? (
                      <button type="button" className="action-btn primary">
                        Start 5-Day Demo
                      </button>
                    ) : (
                      <button type="button" className="action-btn primary">
                        Book Course
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* Pagination */}
            <div className="pagination">
              <button type="button" className="pagination-btn" disabled>
                Previous
              </button>
              <button type="button" className="pagination-btn active">
                1
              </button>
              <button type="button" className="pagination-btn">
                2
              </button>
              <button type="button" className="pagination-btn">
                3
              </button>
              <button type="button" className="pagination-btn">
                Next
              </button>
            </div>
          </>
        ) : (
          <ul className="explore-list skills-grid">
            {skills.map((skill) => (
              <li key={skill.id} className="explore-item skill-card">
                {/* Skill Thumbnail */}
                <div className="skill-thumbnail">
                  {skill.thumbnail ? (
                    <img src={skill.thumbnail} alt={skill.name} />
                  ) : (
                    <div className="skill-thumbnail-placeholder">
                      <span className="thumbnail-icon">🎯</span>
                    </div>
                  )}
                </div>

                <div className="explore-item-main">
                  <strong className="skill-name">{skill.name}</strong>
                  <div className="skill-category-level">
                    <span className="skill-category">{skill.category}</span>
                    <span className="skill-level-badge">{skill.level}</span>
                  </div>
                  <div className="skill-instructor">
                    <span className="instructor-name">{skill.user?.name}</span>
                    <span className="instructor-role-badge">
                      {skill.user?.category === 1 ? '🔄 Exchanger' : skill.user?.category === 2 ? '👨‍🏫 Tutor' : '👤 User'}
                    </span>
                  </div>
                  {skill.user?.bio ? <span className="helper-text skill-description">{skill.user.bio}</span> : null}
                  <div className="mode-badges skill-availability">
                    {skill.isSwapAvailable ? (
                      <span className="mode-badge mode-swap availability-badge swap-badge">🔄 Free Swap</span>
                    ) : null}
                    {skill.isPaidAvailable ? (
                      <span className="mode-badge mode-paid availability-badge paid-badge">
                        💰 Paid from ₹{skill.minPaidPrice ?? Number(skill.price) ?? '—'}/session
                        {getEnabledTracks(skill.levelPlans).length > 0
                          ? ` (${getEnabledTracks(skill.levelPlans).join(', ')})`
                          : ''}
                      </span>
                    ) : null}
                  </div>
                  <div className="skill-rating">
                    <span className="rating-stars">★★★★★</span>
                    <span className="rating-value">{skill.user?.rating ?? 0}</span>
                    <span className="rating-count">({skill.user?.reviewCount ?? 0})</span>
                  </div>
                  <div className="skill-stats">
                    <span className="stat-item">
                      <strong>👥 {skill.swapCount || 0}</strong> swaps
                    </span>
                    <span className="stat-item">
                      <strong>⏱ {skill.duration || 'Flexible'}</strong>
                    </span>
                  </div>
                </div>
                <div className="explore-item-actions skill-actions">
                  <button type="button" className="action-btn secondary" onClick={() => setProfileUserId(skill.user?.id)}>
                    👤 View Profile
                  </button>
                  <button type="button" className="action-btn secondary" onClick={() => setDetailSkill(skill)}>
                    📋 View Details
                  </button>
                  {canSendRequests && skill.isSwapAvailable && !isOwnTeachSkill(skill, user?.id) ? (
                    <button type="button" className="action-btn primary" onClick={() => openSwapForm(skill)}>
                      🔄 Send Swap Request
                    </button>
                  ) : null}
                  {skill.isPaidAvailable ? (
                    <button
                      type="button"
                      className="action-btn primary"
                      onClick={() => {
                        setPaidSkill(skill)
                        setPaidTrack(null)
                      }}
                    >
                      💰 Book Paid Session
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        {!loading && !isLearner && skills.length > 0 ? (
          <div className="pagination">
            <button type="button" className="pagination-btn" disabled>
              Previous
            </button>
            <button type="button" className="pagination-btn active">
              1
            </button>
            <button type="button" className="pagination-btn">
              2
            </button>
            <button type="button" className="pagination-btn">
              3
            </button>
            <button type="button" className="pagination-btn">
              Next
            </button>
          </div>
        ) : null}
      </SectionCard>

      {profileUserId ? (
        <UserProfileModal
          userId={profileUserId}
          onClose={() => setProfileUserId(null)}
          onSelectSkill={(selected) => {
            setProfileUserId(null)
            if (isOwnTeachSkill(selected, user?.id)) return
            if (selected.isPaidAvailable && !selected.isSwapAvailable) {
              setPaidSkill(selected)
            } else {
              openSwapForm(selected)
            }
          }}
        />
      ) : null}

      {detailSkill ? (
        <SkillDetailModal
          skill={detailSkill}
          onClose={() => setDetailSkill(null)}
          canSendSwap={canSendRequests && !isOwnTeachSkill(detailSkill, user?.id)}
          onSwap={() => {
            setDetailSkill(null)
            openSwapForm(detailSkill)
          }}
          onBookPaid={(track) => {
            setDetailSkill(null)
            setPaidSkill(detailSkill)
            setPaidTrack(track)
          }}
        />
      ) : null}

      {paidSkill ? (
        <BookPaidModal
          skill={paidSkill}
          initialTrack={paidTrack}
          onClose={() => {
            setPaidSkill(null)
            setPaidTrack(null)
          }}
          onBooked={onRequestSent}
        />
      ) : null}

      {selectedCourse ? (
        <div className="modal-overlay" onClick={() => setSelectedCourse(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <CourseDetailsPage course={selectedCourse} onClose={() => setSelectedCourse(null)} />
          </div>
        </div>
      ) : null}
    </>
  )
}

export default ExploreSection
