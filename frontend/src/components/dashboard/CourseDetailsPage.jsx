import { useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { formatRelativeTime } from '../../utils/formatters'

function CourseDetailsPage({ course, onClose }) {
  const { user } = useAuthContext()
  const [activeLevel, setActiveLevel] = useState('Beginner')
  const [showDemo, setShowDemo] = useState(false)
  const [demoDaysLeft, setDemoDaysLeft] = useState(5)

  if (!course) return null

  const levels = course.levels || [
    { levelName: 'Beginner', price: 500, duration: '4 Weeks', modules: 8, assignments: 5, quizzes: 3 },
    { levelName: 'Intermediate', price: 1000, duration: '6 Weeks', modules: 12, assignments: 8, quizzes: 5 },
    { levelName: 'Advanced', price: 2000, duration: '8 Weeks', modules: 16, assignments: 10, quizzes: 7 },
  ]

  const activeLevelData = levels.find((l) => l.levelName === activeLevel) || levels[0]

  // AI Learning Roadmap
  const generateRoadmap = (level) => {
    const roadmaps = {
      Beginner: [
        { week: 1, topic: 'Introduction & Basics', icon: '📚' },
        { week: 2, topic: 'Core Concepts & Variables', icon: '🔧' },
        { week: 3, topic: 'Control Flow & Functions', icon: '⚡' },
        { week: 4, topic: 'Data Structures & Mini Project', icon: '🎯' },
      ],
      Intermediate: [
        { week: 1, topic: 'Advanced Data Structures', icon: '📊' },
        { week: 2, topic: 'Algorithms & Optimization', icon: '🚀' },
        { week: 3, topic: 'Design Patterns', icon: '🎨' },
        { week: 4, topic: 'API Integration', icon: '🔗' },
        { week: 5, topic: 'Database Operations', icon: '💾' },
        { week: 6, topic: 'Full Project Deployment', icon: '🚀' },
      ],
      Advanced: [
        { week: 1, topic: 'System Architecture', icon: '🏗️' },
        { week: 2, topic: 'Performance Optimization', icon: '⚡' },
        { week: 3, topic: 'Security Best Practices', icon: '🔒' },
        { week: 4, topic: 'Scalability Patterns', icon: '📈' },
        { week: 5, topic: 'Advanced Testing', icon: '🧪' },
        { week: 6, topic: 'DevOps & CI/CD', icon: '🔄' },
        { week: 7, topic: 'Microservices', icon: '🔀' },
        { week: 8, topic: 'Capstone Project', icon: '🎯' },
      ],
    }
    return roadmaps[level] || roadmaps.Beginner
  }

  const roadmap = generateRoadmap(activeLevel)

  const handleStartDemo = () => {
    setShowDemo(true)
    setDemoDaysLeft(5)
  }

  const handleBookCourse = () => {
    // In a real implementation, this would integrate with Razorpay/Stripe
    alert(`Booking ${activeLevel} level for ₹${activeLevelData.price}...`)
  }

  return (
    <div className="course-details-page">
      <SectionCard title={course.courseTitle}>
        <div className="course-details-header">
          <div className="course-details-tutor">
            <div className="course-tutor-avatar">
              {course.tutor?.profilePhoto ? (
                <img src={course.tutor.profilePhoto} alt="" />
              ) : (
                <span>{course.tutor?.name?.charAt(0) || 'T'}</span>
              )}
            </div>
            <div className="course-tutor-details">
              <span className="tutor-name">{course.tutor?.name}</span>
              <span className="tutor-role">Tutor</span>
              <div className="tutor-rating">
                <span className="rating-stars">★★★★★</span>
                <span className="rating-value">{course.tutor?.rating ?? 0}</span>
                <span className="rating-count">({course.tutor?.reviewCount ?? 0} reviews)</span>
              </div>
            </div>
          </div>
          <div className="course-details-stats">
            <div className="stat-box">
              <span className="stat-value">{course.studentCount || 0}</span>
              <span className="stat-label">Students</span>
            </div>
            <div className="stat-box">
              <span className="stat-value">{activeLevelData.duration}</span>
              <span className="stat-label">Duration</span>
            </div>
            <div className="stat-box">
              <span className="stat-value">{activeLevelData.modules}</span>
              <span className="stat-label">Modules</span>
            </div>
          </div>
        </div>

        {course.description ? (
          <div className="course-details-description">
            <h4 className="subsection-title">About this course</h4>
            <p className="helper-text">{course.description}</p>
          </div>
        ) : null}

        {/* Level Selection Tabs */}
        <div className="course-level-tabs">
          {levels.map((level) => (
            <button
              key={level.levelName}
              type="button"
              className={`level-tab ${activeLevel === level.levelName ? 'active' : ''}`}
              onClick={() => setActiveLevel(level.levelName)}
            >
              <span className="level-tab-name">{level.levelName}</span>
              <span className="level-tab-price">₹{level.price}</span>
            </button>
          ))}
        </div>

        {/* AI Learning Roadmap */}
        <div className="ai-roadmap-section">
          <h3 className="subsection-title">
            <span className="ai-icon">🤖</span> AI Learning Roadmap - {activeLevel} Level
          </h3>
          <p className="helper-text">
            Personalized learning path generated based on course curriculum and optimal learning sequence
          </p>
          <div className="roadmap-timeline">
            {roadmap.map((item) => (
              <div key={item.week} className="roadmap-item">
                <div className="roadmap-marker">
                  <span className="roadmap-icon">{item.icon}</span>
                  <span className="roadmap-week">Week {item.week}</span>
                </div>
                <div className="roadmap-content">
                  <h4 className="roadmap-topic">{item.topic}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Course Syllabus */}
        <div className="course-syllabus-section">
          <h3 className="subsection-title">Course Syllabus</h3>
          <div className="syllabus-list">
            {Array.from({ length: activeLevelData.modules }, (_, i) => (
              <div key={i} className={`syllabus-item ${i === 0 ? 'unlocked' : 'locked'}`}>
                <div className="syllabus-item-header">
                  <span className="syllabus-icon">{i === 0 ? '✅' : '🔒'}</span>
                  <span className="syllabus-title">Module {i + 1}: {activeLevel === 'Beginner' ? 
                    ['Introduction to Python', 'Variables & Data Types', 'Control Flow', 'Functions', 'Lists & Tuples', 'Dictionaries', 'File Handling', 'Mini Project'][i] :
                    activeLevel === 'Intermediate' ?
                    ['Advanced Data Structures', 'Algorithms', 'OOP Concepts', 'Exception Handling', 'File Operations', 'API Integration', 'Database Basics', 'Testing', 'Deployment', 'Project Phase 1', 'Project Phase 2', 'Final Project'][i] :
                    ['System Design', 'Performance Tuning', 'Security', 'Scalability', 'Microservices', 'DevOps', 'Advanced Testing', 'Capstone Project'][i]
                  }</span>
                </div>
                {i === 0 ? (
                  <div className="syllabus-item-meta">
                    <span className="meta-item">📝 Assignment</span>
                    <span className="meta-item">🧪 Quiz</span>
                    <span className="meta-item">🎥 Video</span>
                  </div>
                ) : (
                  <span className="syllabus-lock-reason">Complete previous module to unlock</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Live Sessions */}
        <div className="live-sessions-section">
          <h3 className="subsection-title">Live Sessions</h3>
          <div className="live-session-card">
            <div className="live-session-info">
              <span className="live-session-badge">Upcoming</span>
              <h4 className="live-session-title">Introduction to {activeLevel} Concepts</h4>
              <p className="live-session-time">Tomorrow at 7:00 PM IST</p>
              <p className="live-session-tutor">by {course.tutor?.name}</p>
            </div>
            <button type="button" className="action-btn primary">
              Set Reminder
            </button>
          </div>
        </div>

        {/* Pricing & Actions */}
        <div className="course-details-actions">
          <div className="course-pricing-card">
            <h4 className="pricing-title">{activeLevel} Level</h4>
            <div className="pricing-details">
              <span className="pricing-price">₹{activeLevelData.price}</span>
              <span className="pricing-duration">{activeLevelData.duration}</span>
            </div>
            <div className="pricing-includes">
              <span className="include-item">✓ {activeLevelData.modules} Modules</span>
              <span className="include-item">✓ {activeLevelData.assignments} Assignments</span>
              <span className="include-item">✓ {activeLevelData.quizzes} Quizzes</span>
              <span className="include-item">✓ Live Sessions</span>
              <span className="include-item">✓ Certificate</span>
            </div>
          </div>

          <div className="action-buttons">
            {course.hasDemo && !showDemo ? (
              <>
                <button type="button" className="action-btn secondary" onClick={handleStartDemo}>
                  Start 5-Day Demo
                </button>
                <button type="button" className="action-btn primary" onClick={handleBookCourse}>
                  Book Full Course
                </button>
              </>
            ) : showDemo ? (
              <div className="demo-active-banner">
                <span className="demo-icon">⏱️</span>
                <div className="demo-info">
                  <h4 className="demo-title">Demo Active</h4>
                  <p className="demo-timer">Demo Ends In: {demoDaysLeft} Days</p>
                  <p className="demo-note">Only Module 1 is unlocked during demo</p>
                </div>
                <button type="button" className="action-btn primary" onClick={handleBookCourse}>
                  Unlock Full Course
                </button>
              </div>
            ) : (
              <button type="button" className="action-btn primary" onClick={handleBookCourse}>
                Book Full Course - ₹{activeLevelData.price}
              </button>
            )}
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

export default CourseDetailsPage
