import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchFeed } from '../../services/feedService'
import { fetchUserStats, fetchLearnerStats } from '../../services/userService'
import { updateAvailability } from '../../services/dashboardService'
import { fetchContinueLearning, fetchUpcomingSession, fetchDemoCourse } from '../../services/courseService'
import { formatRelativeTime } from '../../utils/formatters'

const WEEKDAYS = [
  { key: 'mon', label: 'MON' },
  { key: 'tue', label: 'TUE' },
  { key: 'wed', label: 'WED' },
  { key: 'thu', label: 'THU' },
  { key: 'fri', label: 'FRI' },
  { key: 'sat', label: 'SAT' },
  { key: 'sun', label: 'SUN' },
]
const DEFAULT_AVAILABILITY = Object.fromEntries(WEEKDAYS.map((d) => [d.key, '']))

const parseTimeRange = (value) => {
  const [start = '', end = ''] = String(value || '').split('-').map((part) => part.trim())
  return { start, end }
}

const formatTimeRange = (start, end) => {
  if (!start && !end) return ''
  if (!start) return end
  if (!end) return start
  return `${start}-${end}`
}

const displayTimeRange = (value) => {
  const { start, end } = parseTimeRange(value)
  if (!start) return 'Not available'
  return end ? `${start} - ${end}` : start
}

const LEARNER_STAT_CARDS = [
  {
    key: 'activeCourses',
    field: 'activeCourses',
    label: 'Active Courses',
    tone: 'blue',
    icon: '📚',
  },
  {
    key: 'completedCourses',
    field: 'completedCourses',
    label: 'Completed Courses',
    tone: 'green',
    icon: '✅',
  },
  {
    key: 'certificates',
    field: 'certificates',
    label: 'Certificates',
    tone: 'purple',
    icon: '🎓',
  },
  {
    key: 'xpPoints',
    field: 'xpPoints',
    label: 'XP Points',
    tone: 'amber',
    icon: '⭐',
  },
  {
    key: 'learningStreak',
    field: 'learningStreak',
    label: 'Learning Streak',
    tone: 'orange',
    icon: '🔥',
  },
]

const TUTOR_STAT_CARDS = [
  {
    key: 'totalCourses',
    field: 'totalCourses',
    label: 'Total Courses',
    tone: 'blue',
    icon: '📚',
  },
  {
    key: 'studentsEnrolled',
    field: 'studentsEnrolled',
    label: 'Students Enrolled',
    tone: 'green',
    icon: '👥',
  },
  {
    key: 'monthlyEarnings',
    field: 'monthlyEarnings',
    label: 'Monthly Earnings',
    tone: 'amber',
    icon: '💰',
  },
  {
    key: 'ratings',
    field: 'ratings',
    label: 'Ratings',
    tone: 'purple',
    icon: '⭐',
  },
]

const EXCHANGER_STAT_CARDS = [
  {
    key: 'skillsTeach',
    field: 'skillsHave',
    label: 'Skills I Teach',
    tab: 'skills',
    tone: 'blue',
    icon: '�',
  },
  {
    key: 'skillsWant',
    field: 'skillsWant',
    label: 'Skills I Want',
    tab: 'skills',
    tone: 'green',
    icon: '🎯',
  },
  {
    key: 'activeSwaps',
    field: 'approvedSwaps',
    label: 'Active Swaps',
    tab: 'requests',
    tone: 'purple',
    icon: '⇄',
  },
  {
    key: 'trustScore',
    field: 'trustScore',
    label: 'Trust Score',
    tone: 'amber',
    icon: '🛡️',
  },
]

function OverviewSection({ onNavigateTab }) {
  const { user, token } = useAuthContext()
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [availability, setAvailability] = useState(DEFAULT_AVAILABILITY)
  const [availMessage, setAvailMessage] = useState('')
  const [editingAvailability, setEditingAvailability] = useState(false)
  
  // Learner-specific state
  const [learnerStats, setLearnerStats] = useState(null)
  const [tutorStats, setTutorStats] = useState(null)
  const [continueLearning, setContinueLearning] = useState(null)
  const [upcomingSession, setUpcomingSession] = useState(null)
  const [demoCourse, setDemoCourse] = useState(null)
  const [recentCertificate, setRecentCertificate] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [continueSwap, setContinueSwap] = useState(null)
  const [courseProgress, setCourseProgress] = useState(null)
  const [learningActivity, setLearningActivity] = useState([])
  const [tutorAssignments, setTutorAssignments] = useState(null)
  const [enrollmentActivity, setEnrollmentActivity] = useState([])
  const [pendingSwapRequests, setPendingSwapRequests] = useState([])
  const [recommendedMatches, setRecommendedMatches] = useState([])

  const isLearner = Number(user?.category) === 3
  const isTutor = Number(user?.category) === 2
  const isExchanger = Number(user?.category) === 1

  const loadStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetchUserStats(token)
      if (isLearner) {
        setLearnerStats(response.data)
      } else if (isTutor) {
        setTutorStats(response.data)
      } else {
        setStats(response.data)
      }
    } catch {
      setStats(null)
      setLearnerStats(null)
      setTutorStats(null)
    }
  }, [token, isLearner, isTutor])

  const loadActivity = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetchFeed(token)
      const rows = response.data?.recentActivity || []
      setActivity(rows)
    } catch {
      setActivity([])
    }
  }, [token])

  const loadLearnerData = useCallback(async () => {
    if (!token || !isLearner) return
    try {
      const [learnerStatsResponse, continueLearningResponse, upcomingSessionResponse, demoCourseResponse] = await Promise.all([
        fetchLearnerStats(token),
        fetchContinueLearning(token).catch(() => ({ data: null })),
        fetchUpcomingSession(token).catch(() => ({ data: null })),
        fetchDemoCourse(token).catch(() => ({ data: null })),
      ])
      
      if (learnerStatsResponse?.data) {
        const dashboardData = learnerStatsResponse.data
        setLearnerStats({
          activeCourses: dashboardData.progress?.coursesAsLearner || 0,
          completedCourses: dashboardData.progress?.coursesAsLearner || 0,
          certificates: dashboardData.progress?.certificatesEarned || 0,
          xpPoints: dashboardData.progress?.xp || 0,
          learningStreak: dashboardData.progress?.learningStreak || 0,
        })
        setRecentCertificate(dashboardData.progress?.certificatesEarned > 0 ? {
          certificateName: 'Course Completion',
        } : null)
      }
      
      if (continueLearningResponse?.data) {
        setContinueLearning(continueLearningResponse.data)
      }
      
      if (upcomingSessionResponse?.data) {
        setUpcomingSession(upcomingSessionResponse.data)
      }
      
      if (demoCourseResponse?.data) {
        setDemoCourse(demoCourseResponse.data)
      }
    } catch {
      setLearnerStats(null)
      setContinueLearning(null)
      setUpcomingSession(null)
      setDemoCourse(null)
      setRecentCertificate(null)
    }
  }, [token, isLearner])

  useEffect(() => {
    setAvailability({
      ...DEFAULT_AVAILABILITY,
      ...(user?.availabilitySchedule || {}),
    })
  }, [user])

  useEffect(() => {
    loadStats()
    loadActivity()
    loadLearnerData()
  }, [loadStats, loadActivity, loadLearnerData])

  const activityItems = []
  for (const req of activity) {
    const skillName = req.skill || req.Skill?.name || 'skill swap'
    const activityType = req.activityType || req.type || 'swap'

    if (activityType === 'session_scheduled') {
      activityItems.push({
        id: `session-${req.id}`,
        title: `New session scheduled: ${req.title || skillName}`,
        time: formatRelativeTime(req.updatedAt || req.createdAt),
        icon: '📅',
      })
    } else if (activityType === 'assignment_submitted') {
      activityItems.push({
        id: `assignment-${req.id}`,
        title: `Assignment submitted: ${req.assignmentName || skillName}`,
        time: formatRelativeTime(req.updatedAt || req.createdAt),
        icon: '📝',
      })
    } else if (activityType === 'certificate_earned') {
      activityItems.push({
        id: `cert-${req.id}`,
        title: `Certificate earned: ${req.certificateName || skillName}`,
        time: formatRelativeTime(req.updatedAt || req.createdAt),
        icon: '🎓',
      })
    } else if (activityType === 'swap_request') {
      activityItems.push({
        id: `swap-${req.id}`,
        title: `New swap request received: ${skillName}`,
        time: formatRelativeTime(req.updatedAt || req.createdAt),
        icon: '⇄',
      })
    } else if (req.status === 'completed') {
      activityItems.push({
        id: `req-${req.id}`,
        title: `Completed swap: ${skillName}`,
        time: formatRelativeTime(req.updatedAt || req.createdAt),
        icon: '✅',
      })
    } else {
      activityItems.push({
        id: `req-${req.id}`,
        title: `Active swap started: ${skillName}`,
        time: formatRelativeTime(req.updatedAt || req.createdAt),
        icon: '⇄',
      })
    }
  }
  if (stats?.skillsHave > 0 && activityItems.length < 3) {
    activityItems.push({
      id: 'first-skill',
      title: 'First skill added',
      time: 'Recently',
      icon: '📘',
    })
  }
  const showAvailability = [1, 2].includes(Number(user?.category))

  return (
    <div className="dashboard-page-stack">
      {/* Welcome Section */}
      <SectionCard title="">
        <h1 className="welcome-title">Welcome back, {user?.name || 'User'}! 👋</h1>
        <p className="welcome-subtitle">
          {isLearner && 'Continue your learning journey and achieve your goals.'}
          {isTutor && 'Manage your courses and help students succeed.'}
          {isExchanger && 'Exchange skills and grow your network.'}
        </p>
      </SectionCard>

      {isLearner && learnerStats ? (
        <div className="stats-grid stats-grid--modern">
          {LEARNER_STAT_CARDS.map((card) => (
            <article key={card.key} className={`stat-card stat-card--${card.tone}`}>
              <div className="stat-card-top">
                <span className={`stat-icon stat-icon--${card.tone}`} aria-hidden="true">
                  {card.icon}
                </span>
                <span className="stat-value">{learnerStats[card.field] ?? 0}</span>
              </div>
              <span className="stat-label">{card.label}</span>
            </article>
          ))}
        </div>
      ) : isTutor && tutorStats ? (
        <div className="stats-grid stats-grid--modern">
          {TUTOR_STAT_CARDS.map((card) => (
            <article key={card.key} className={`stat-card stat-card--${card.tone}`}>
              <div className="stat-card-top">
                <span className={`stat-icon stat-icon--${card.tone}`} aria-hidden="true">
                  {card.icon}
                </span>
                <span className="stat-value">{tutorStats[card.field] ?? 0}</span>
              </div>
              <span className="stat-label">{card.label}</span>
            </article>
          ))}
        </div>
      ) : isExchanger && stats ? (
        <div className="stats-grid stats-grid--modern">
          {EXCHANGER_STAT_CARDS.map((card) => (
            <article key={card.key} className={`stat-card stat-card--${card.tone}`}>
              <div className="stat-card-top">
                <span className={`stat-icon stat-icon--${card.tone}`} aria-hidden="true">
                  {card.icon}
                </span>
                <span className="stat-value">{stats[card.field] ?? 0}</span>
              </div>
              <span className="stat-label">{card.label}</span>
              <button
                type="button"
                className="stat-view-all"
                onClick={() => onNavigateTab?.(card.tab)}
              >
                View all →
              </button>
            </article>
          ))}
        </div>
      ) : null}

      {/* XP Progress Bar */}
      <SectionCard title="XP Progress">
        <div className="xp-progress-container">
          <div className="xp-progress-bar">
            <div className="xp-progress-fill" style={{ width: `${Math.min(((user?.xp || 0) / 500) * 100, 100)}%` }}>
              <span className="xp-progress-text">{user?.xp || 0} / 500 XP</span>
            </div>
          </div>
          <p className="helper-text">Earn more XP by completing courses, swaps, and activities!</p>
        </div>
      </SectionCard>

      {/* Dynamic Tip Section */}
      <SectionCard title="💡 Tip of the Day">
        <p className="tip-text">
          {isLearner && 'Complete quizzes and assignments to earn XP faster and unlock certificates.'}
          {isTutor && 'Upload recordings and provide feedback to improve your ratings and attract more students.'}
          {isExchanger && 'Update your availability and skills regularly to get better swap matches.'}
        </p>
      </SectionCard>

      {/* Quick Actions */}
      <SectionCard title="Quick Actions">
        <div className="quick-actions-grid">
          {isLearner && (
            <>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('explore')}>
                <span className="quick-action-icon">🔍</span>
                <span className="quick-action-label">Explore Courses</span>
              </button>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('progress')}>
                <span className="quick-action-icon">📚</span>
                <span className="quick-action-label">Continue Learning</span>
              </button>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('progress')}>
                <span className="quick-action-icon">🎓</span>
                <span className="quick-action-label">View Certificates</span>
              </button>
            </>
          )}
          {isTutor && (
            <>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('courses')}>
                <span className="quick-action-icon">➕</span>
                <span className="quick-action-label">Create Course</span>
              </button>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('paid')}>
                <span className="quick-action-icon">👥</span>
                <span className="quick-action-label">Manage Students</span>
              </button>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('paid')}>
                <span className="quick-action-icon">📤</span>
                <span className="quick-action-label">Upload Recording</span>
              </button>
            </>
          )}
          {isExchanger && (
            <>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('skills')}>
                <span className="quick-action-icon">➕</span>
                <span className="quick-action-label">Add Skill</span>
              </button>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('explore')}>
                <span className="quick-action-icon">🔍</span>
                <span className="quick-action-label">Explore Skills</span>
              </button>
              <button type="button" className="quick-action-btn" onClick={() => onNavigateTab?.('requests')}>
                <span className="quick-action-icon">⇄</span>
                <span className="quick-action-label">View Swap Requests</span>
              </button>
            </>
          )}
        </div>
      </SectionCard>

      <div className="overview-columns">
        <div className="overview-column overview-column--left">
          {/* Learner-specific sections */}
          {isLearner && (
            <>
              {continueLearning && (
                <SectionCard title="Continue Learning">
                  <div className="continue-learning-card">
                    <h3 className="continue-learning-title">{continueLearning.courseName}</h3>
                    <div className="continue-learning-progress">
                      <div className="progress-bar-fill" style={{ width: `${continueLearning.progress}%` }}>
                        <span className="progress-text">{continueLearning.progress}%</span>
                      </div>
                    </div>
                    <button type="button" className="btn-primary">
                      Resume Course
                    </button>
                  </div>
                </SectionCard>
              )}

              {/* Course Progress Card */}
              {courseProgress && (
                <SectionCard title="Course Progress">
                  <div className="course-progress-card">
                    <h3 className="course-progress-title">{courseProgress.courseName}</h3>
                    <div className="course-progress-details">
                      <div className="course-progress-bar">
                        <div className="progress-bar-fill" style={{ width: `${courseProgress.progress}%` }}>
                          <span className="progress-text">{courseProgress.progress}% Complete</span>
                        </div>
                      </div>
                      <p className="course-progress-info">
                        {courseProgress.modulesCompleted} / {courseProgress.totalModules} modules completed
                      </p>
                    </div>
                    <button type="button" className="btn-primary">
                      Continue Learning
                    </button>
                  </div>
                </SectionCard>
              )}

              {demoCourse && (
                <SectionCard title="Demo Course Status">
                  <div className="demo-course-card">
                    <h3 className="demo-course-title">{demoCourse.courseName}</h3>
                    <p className="demo-course-remaining">{demoCourse.daysRemaining} Days Remaining</p>
                  </div>
                </SectionCard>
              )}

              {recentCertificate && (
                <SectionCard title="Recent Certificate">
                  <div className="recent-certificate-card">
                    <h3 className="certificate-title">{recentCertificate.certificateName}</h3>
                    <p className="certificate-earned">Earned</p>
                    <button type="button" className="btn-primary">
                      Download Certificate
                    </button>
                  </div>
                </SectionCard>
              )}

              {/* Recent Learning Activity */}
              {learningActivity.length > 0 && (
                <SectionCard title="Recent Learning Activity">
                  <ul className="activity-timeline">
                    {learningActivity.slice(0, 5).map((item) => (
                      <li key={item.id}>
                        <span className="activity-icon" aria-hidden="true">{item.icon}</span>
                        <div>
                          <p className="activity-title">{item.title}</p>
                          <p className="activity-time">{item.time}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </SectionCard>
              )}
            </>
          )}

          {/* Exchanger-specific sections */}
          {isExchanger && (
            <>
              {continueSwap && (
                <SectionCard title="Upcoming Swap Session">
                  <div className="continue-swap-card">
                    <h3 className="continue-swap-title">{continueSwap.title}</h3>
                    {continueSwap.partnerName && (
                      <p className="continue-swap-partner">Partner: {continueSwap.partnerName}</p>
                    )}
                    <p className="continue-swap-time">{continueSwap.nextSession}</p>
                    <button type="button" className="btn-primary">
                      View Swap Details
                    </button>
                  </div>
                </SectionCard>
              )}

              {recommendedMatches.length > 0 && (
                <SectionCard title="Recommended Matches">
                  <div className="recommended-matches-list">
                    {recommendedMatches.slice(0, 3).map((match) => (
                      <div key={match.id} className="recommended-match-item">
                        <div className="match-info">
                          <p className="match-title">{match.skill}</p>
                          <p className="match-partner">{match.partnerName}</p>
                          <p className="match-compatibility">
                            Compatibility: {match.compatibility}%
                          </p>
                        </div>
                        <button type="button" className="btn-primary btn-sm">
                          Request Swap
                        </button>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              )}

              {pendingSwapRequests.length > 0 && (
                <SectionCard title="Pending Swap Requests">
                  <div className="pending-swaps-list">
                    {pendingSwapRequests.slice(0, 3).map((request) => (
                      <div key={request.id} className="pending-swap-item">
                        <div className="pending-swap-info">
                          <p className="pending-swap-title">{request.title}</p>
                          <p className="pending-swap-partner">{request.partnerName}</p>
                        </div>
                        <div className="pending-swap-actions">
                          <button type="button" className="btn-primary btn-sm">
                            Accept
                          </button>
                          <button type="button" className="btn-ghost btn-sm">
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="stat-view-all">
                    View all requests →
                  </button>
                </SectionCard>
              )}

              <SectionCard
                title="My Skills"
                action={
                  <button type="button" className="btn-primary" onClick={() => onNavigateTab?.('skills')}>
                    + Add New Skill
                  </button>
                }
              >
                <p className="helper-text">
                  You have {stats?.skillsHave ?? 0} skills to teach and {stats?.skillsWant ?? 0} skills you want to learn.
                </p>
                <button
                  type="button"
                  className="stat-view-all"
                  onClick={() => onNavigateTab?.('skills')}
                >
                  Manage Skills →
                </button>
              </SectionCard>
            </>
          )}

          {/* Upcoming Session - Available for all roles */}
          {isLearner && !upcomingSession && (
            <SectionCard title="Upcoming Session">
              <div className="upcoming-session-card">
                <p className="helper-text">No sessions scheduled</p>
              </div>
            </SectionCard>
          )}
          {upcomingSession && (
            <SectionCard title="Upcoming Live Session">
              <div className="upcoming-session-card">
                <h3 className="upcoming-session-title">{upcomingSession.title}</h3>
                <p className="upcoming-session-time">{upcomingSession.time}</p>
                {isTutor && upcomingSession.studentCount && (
                  <p className="upcoming-session-students">
                    {upcomingSession.studentCount} students enrolled
                  </p>
                )}
                <div className="upcoming-session-actions">
                  <button type="button" className="btn-primary">
                    Join Session
                  </button>
                  <button type="button" className="btn-ghost">
                    View Details
                  </button>
                </div>
              </div>
            </SectionCard>
          )}

          {/* Tutor-specific sections */}
          {isTutor && (
            <>
              <SectionCard title="Recent Enrollments">
                <div className="enrollments-card">
                  <p className="enrollments-count">3 new students enrolled</p>
                  <button type="button" className="btn-primary">
                    View Students
                  </button>
                </div>
              </SectionCard>

              <SectionCard title="Assignments Pending Review">
                <div className="assignments-pending-card">
                  <p className="assignments-count">5 assignments pending review</p>
                  <button type="button" className="btn-primary">
                    Review Assignments
                  </button>
                </div>
              </SectionCard>
            </>
          )}

          {/* Notifications Widget */}
          <SectionCard title="Notifications">
            {notifications.length === 0 ? (
              <p className="helper-text">No new notifications</p>
            ) : (
              <ul className="notifications-list">
                {notifications.slice(0, 5).map((notif) => (
                  <li key={notif.id} className="notification-item">
                    <span className="notification-icon">{notif.icon}</span>
                    <div className="notification-content">
                      <p className="notification-title">{notif.title}</p>
                      <p className="notification-time">{notif.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="stat-view-all"
              onClick={() => onNavigateTab?.('messages')}
            >
              View all notifications →
            </button>
          </SectionCard>

          {showAvailability ? (
            <SectionCard title="Availability schedule">
              <div className="availability-grid">
                {WEEKDAYS.map((day) => (
                  <div key={day.key} className="availability-card">
                    <span className="availability-card-label">{day.label}</span>
                    <span className="availability-card-slot">
                      {displayTimeRange(availability[day.key])}
                    </span>
                  </div>
                ))}
              </div>
              {editingAvailability ? (
                <form
                  className="auth-form dashboard-form availability-edit-form"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setAvailMessage('')
                    try {
                      await updateAvailability(token, availability)
                      setAvailMessage('Availability saved.')
                      setEditingAvailability(false)
                    } catch (err) {
                      setAvailMessage(err.message)
                    }
                  }}
                >
                  <div className="availability-edit-grid">
                    {WEEKDAYS.map((day) => {
                      const { start, end } = parseTimeRange(availability[day.key])
                      return (
                        <label key={day.key} className="availability-edit-row">
                          <span className="availability-edit-day">{day.label}</span>
                          <input
                            type="time"
                            value={start}
                            onChange={(e) =>
                              setAvailability((prev) => ({
                                ...prev,
                                [day.key]: formatTimeRange(e.target.value, end),
                              }))
                            }
                          />
                          <span className="availability-edit-separator">to</span>
                          <input
                            type="time"
                            value={end}
                            onChange={(e) =>
                              setAvailability((prev) => ({
                                ...prev,
                                [day.key]: formatTimeRange(start, e.target.value),
                              }))
                            }
                          />
                        </label>
                      )
                    })}
                  </div>
                  <p className="helper-text">Leave time fields empty to mark a day unavailable.</p>
                  {availMessage ? <p className="helper-text">{availMessage}</p> : null}
                  <div className="inline-actions">
                    <button type="submit">Save availability</button>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setEditingAvailability(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="btn-outline availability-edit-btn"
                  onClick={() => setEditingAvailability(true)}
                >
                  Edit Availability
                </button>
              )}
            </SectionCard>
          ) : null}
        </div>

        <div className="overview-column overview-column--right">
          <SectionCard title="Recent activity">
            {activityItems.length === 0 ? (
              <p className="helper-text">Start exploring skills to begin your learning journey.</p>
            ) : (
              <ul className="activity-timeline">
                {activityItems.map((item) => (
                  <li key={item.id}>
                    <span className="activity-icon" aria-hidden="true">{item.icon || '•'}</span>
                    <div>
                      <p className="activity-title">{item.title}</p>
                      <p className="activity-time">{item.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="stat-view-all"
              onClick={() => onNavigateTab?.('progress')}
            >
              View all activity →
            </button>
          </SectionCard>
        </div>
      </div>

      <aside className="dashboard-tip-banner">
        <span className="dashboard-tip-icon" aria-hidden="true">
          ★
        </span>
        <p>
          <strong>Tip:</strong> Keep your profile updated and complete more swaps to earn XP and
          rank higher on the leaderboard!
        </p>
      </aside>
    </div>
  )
}

export default OverviewSection
