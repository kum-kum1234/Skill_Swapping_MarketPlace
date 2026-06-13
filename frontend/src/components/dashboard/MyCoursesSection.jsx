import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  LEARNING_TRACKS,
} from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'

const emptyCourseForm = {
  title: '',
  thumbnail: '',
  category: 'Programming',
  description: '',
  skillTags: [],
  difficulty: 'Beginner',
  totalDuration: '',
  demoAvailable: false,
  published: false,
  levels: {
    Beginner: {
      enabled: true,
      price: '',
      syllabus: '',
      duration: '',
      modules: [],
      assignments: [],
      quizzes: [],
    },
    Intermediate: {
      enabled: false,
      price: '',
      syllabus: '',
      duration: '',
      modules: [],
      assignments: [],
      quizzes: [],
    },
    Advanced: {
      enabled: false,
      price: '',
      syllabus: '',
      duration: '',
      modules: [],
      assignments: [],
      quizzes: [],
    },
  },
}

const emptyModule = {
  title: '',
  videoUrl: '',
  notesUrl: '',
  pdfResources: [],
  externalLinks: [],
  codingExamples: '',
}

const emptyAssignment = {
  title: '',
  description: '',
  dueDate: '',
  uploadInstructions: '',
  marks: '',
}

function MyCoursesSection() {
  const { token, user } = useAuthContext()
  const [courses, setCourses] = useState([])
  const [form, setForm] = useState(emptyCourseForm)
  const [showForm, setShowForm] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  // Module editing state
  const [editingLevel, setEditingLevel] = useState(null)
  const [editingModule, setEditingModule] = useState(null)
  const [moduleForm, setModuleForm] = useState(emptyModule)

  // Assignment editing state
  const [editingAssignmentLevel, setEditingAssignmentLevel] = useState(null)
  const [editingAssignment, setEditingAssignment] = useState(null)
  const [assignmentForm, setAssignmentForm] = useState(emptyAssignment)

  const loadCourses = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      // In a real implementation, this would fetch from the backend
      // For now, using mock data
      setCourses([])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadCourses()
  }, [loadCourses])

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    if (type === 'checkbox') {
      setForm((prev) => ({ ...prev, [name]: checked }))
      return
    }
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleLevelChange = (level, field, value) => {
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          [field]: value,
        },
      },
    }))
  }

  const handleLevelCheckbox = (level, field, checked) => {
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: { ...prev.levels[level], [field]: checked },
      },
    }))
  }

  const handleAddModule = (level) => {
    const newModule = { ...emptyModule, id: Date.now() }
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          modules: [...prev.levels[level].modules, newModule],
        },
      },
    }))
  }

  const handleUpdateModule = (level, moduleId, field, value) => {
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          modules: prev.levels[level].modules.map((mod) =>
            mod.id === moduleId ? { ...mod, [field]: value } : mod
          ),
        },
      },
    }))
  }

  const handleDeleteModule = (level, moduleId) => {
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          modules: prev.levels[level].modules.filter((mod) => mod.id !== moduleId),
        },
      },
    }))
  }

  const handleAddAssignment = (level) => {
    const newAssignment = { ...emptyAssignment, id: Date.now() }
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          assignments: [...prev.levels[level].assignments, newAssignment],
        },
      },
    }))
  }

  const handleUpdateAssignment = (level, assignmentId, field, value) => {
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          assignments: prev.levels[level].assignments.map((assign) =>
            assign.id === assignmentId ? { ...assign, [field]: value } : assign
          ),
        },
      },
    }))
  }

  const handleDeleteAssignment = (level, assignmentId) => {
    setForm((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [level]: {
          ...prev.levels[level],
          assignments: prev.levels[level].assignments.filter(
            (assign) => assign.id !== assignmentId
          ),
        },
      },
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      // In a real implementation, this would save to the backend
      if (editingCourse) {
        setCourses((prev) =>
          prev.map((course) => (course.id === editingCourse.id ? { ...form, id: course.id } : course))
        )
        setMessage('Course updated.')
      } else {
        setCourses((prev) => [...prev, { ...form, id: Date.now(), rating: 0, studentsEnrolled: 0 }])
        setMessage('Course created.')
      }
      setForm(emptyCourseForm)
      setShowForm(false)
      setEditingCourse(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (course) => {
    setForm(course)
    setEditingCourse(course)
    setShowForm(true)
  }

  const handleDelete = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return
    setDeletingId(courseId)
    setError('')
    setMessage('')
    try {
      // In a real implementation, this would delete from the backend
      setCourses((prev) => prev.filter((course) => course.id !== courseId))
      setMessage('Course deleted.')
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const handleView = (course) => {
    // In a real implementation, this would navigate to course details
    alert(`Viewing course: ${course.title}`)
  }

  const renderCourseCard = (course) => (
    <div key={course.id} className="course-card">
      <div className="course-thumbnail">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt={course.title} />
        ) : (
          <div className="course-thumbnail-placeholder">📚</div>
        )}
      </div>
      <div className="course-info">
        <h3 className="course-title">{course.title}</h3>
        <p className="course-category">{course.category}</p>
        <div className="course-meta">
          <span className="course-rating">⭐ {course.rating || 0}</span>
          <span className="course-students">👥 {course.studentsEnrolled || 0} students</span>
        </div>
        <div className="course-pricing">
          {LEARNING_TRACKS.map((track) => {
            const level = course.levels[track]
            if (!level?.enabled) return null
            return (
              <span key={track} className="price-tag">
                {track}: ₹{level.price || 0}
              </span>
            )
          })}
        </div>
        <div className="course-status">
          <span className={`status-badge ${course.published ? 'published' : 'draft'}`}>
            {course.published ? 'Published' : 'Draft'}
          </span>
          {course.demoAvailable && <span className="demo-badge">Demo Available</span>}
        </div>
        <p className="course-duration">⏱️ {course.totalDuration}</p>
      </div>
      <div className="course-actions">
        <button
          type="button"
          className="action-btn primary"
          onClick={() => handleEdit(course)}
          disabled={deletingId === course.id}
        >
          Edit Course
        </button>
        <button type="button" className="action-btn secondary" onClick={() => handleView(course)}>
          View Course
        </button>
        <button
          type="button"
          className="action-btn danger"
          onClick={() => handleDelete(course.id)}
          disabled={deletingId === course.id}
        >
          {deletingId === course.id ? 'Deleting...' : 'Delete Course'}
        </button>
      </div>
    </div>
  )

  const renderModuleEditor = (level) => {
    const modules = form.levels[level].modules
    return (
      <div className="modules-editor">
        <div className="modules-header">
          <h4>Modules</h4>
          <button type="button" className="btn-small" onClick={() => handleAddModule(level)}>
            + Add Module
          </button>
        </div>
        {modules.length === 0 ? (
          <p className="helper-text">No modules added yet.</p>
        ) : (
          <div className="modules-list">
            {modules.map((module, index) => (
              <div key={module.id} className="module-item">
                <div className="module-lock-status">
                  {form.demoAvailable && index > 0 ? (
                    <span className="lock-icon">🔒</span>
                  ) : (
                    <span className="unlock-icon">✅</span>
                  )}
                  <span>Module {index + 1}</span>
                </div>
                <input
                  type="text"
                  placeholder="Module title"
                  value={module.title}
                  onChange={(e) => handleUpdateModule(level, module.id, 'title', e.target.value)}
                  className="module-title-input"
                />
                <input
                  type="text"
                  placeholder="Video URL"
                  value={module.videoUrl}
                  onChange={(e) => handleUpdateModule(level, module.id, 'videoUrl', e.target.value)}
                  className="module-input"
                />
                <input
                  type="text"
                  placeholder="Notes URL"
                  value={module.notesUrl}
                  onChange={(e) => handleUpdateModule(level, module.id, 'notesUrl', e.target.value)}
                  className="module-input"
                />
                <input
                  type="text"
                  placeholder="PDF Resources (comma-separated)"
                  value={module.pdfResources.join(', ')}
                  onChange={(e) =>
                    handleUpdateModule(
                      level,
                      module.id,
                      'pdfResources',
                      e.target.value.split(',').map((s) => s.trim())
                    )
                  }
                  className="module-input"
                />
                <input
                  type="text"
                  placeholder="External Links (comma-separated)"
                  value={module.externalLinks.join(', ')}
                  onChange={(e) =>
                    handleUpdateModule(
                      level,
                      module.id,
                      'externalLinks',
                      e.target.value.split(',').map((s) => s.trim())
                    )
                  }
                  className="module-input"
                />
                <textarea
                  placeholder="Coding Examples"
                  value={module.codingExamples}
                  onChange={(e) =>
                    handleUpdateModule(level, module.id, 'codingExamples', e.target.value)
                  }
                  className="module-textarea"
                  rows={2}
                />
                <button
                  type="button"
                  className="btn-small danger"
                  onClick={() => handleDeleteModule(level, module.id)}
                >
                  Delete Module
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const renderAssignmentEditor = (level) => {
    const assignments = form.levels[level].assignments
    return (
      <div className="assignments-editor">
        <div className="assignments-header">
          <h4>Assignments</h4>
          <button type="button" className="btn-small" onClick={() => handleAddAssignment(level)}>
            + Add Assignment
          </button>
        </div>
        {assignments.length === 0 ? (
          <p className="helper-text">No assignments added yet.</p>
        ) : (
          <div className="assignments-list">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="assignment-item">
                <input
                  type="text"
                  placeholder="Assignment title"
                  value={assignment.title}
                  onChange={(e) =>
                    handleUpdateAssignment(level, assignment.id, 'title', e.target.value)
                  }
                  className="assignment-input"
                />
                <textarea
                  placeholder="Description"
                  value={assignment.description}
                  onChange={(e) =>
                    handleUpdateAssignment(level, assignment.id, 'description', e.target.value)
                  }
                  className="assignment-textarea"
                  rows={2}
                />
                <input
                  type="date"
                  value={assignment.dueDate}
                  onChange={(e) =>
                    handleUpdateAssignment(level, assignment.id, 'dueDate', e.target.value)
                  }
                  className="assignment-input"
                />
                <textarea
                  placeholder="Upload instructions"
                  value={assignment.uploadInstructions}
                  onChange={(e) =>
                    handleUpdateAssignment(level, assignment.id, 'uploadInstructions', e.target.value)
                  }
                  className="assignment-textarea"
                  rows={2}
                />
                <input
                  type="number"
                  placeholder="Marks"
                  value={assignment.marks}
                  onChange={(e) =>
                    handleUpdateAssignment(level, assignment.id, 'marks', e.target.value)
                  }
                  className="assignment-input"
                />
                <button
                  type="button"
                  className="btn-small danger"
                  onClick={() => handleDeleteAssignment(level, assignment.id)}
                >
                  Delete Assignment
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (user?.category !== 1 && user?.category !== 2) {
    return (
      <div className="dashboard-grid">
        <SectionCard title="My Courses">
          <p className="helper-text">
            Only Exchangers and Tutors can create and manage courses. Switch your role to Exchanger or Tutor in Overview to access this feature.
          </p>
        </SectionCard>
      </div>
    )
  }

  return (
    <div className="dashboard-page-stack">
      <SectionCard
        title="My Courses"
        action={
          <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
            + Create New Course
          </button>
        }
      >
        <p className="helper-text">
          Create and manage professional courses for learners. Configure modules, assignments, and level-based pricing.
        </p>
        {error ? <p className="error-text">{error}</p> : null}
        {message ? <p className="success-text">{message}</p> : null}
      </SectionCard>

      {showForm && (
        <SectionCard title={editingCourse ? 'Edit Course' : 'Create New Course'}>
          <form className="auth-form dashboard-form" onSubmit={handleSubmit}>
            <label>
              Course Title
              <input
                type="text"
                name="title"
                placeholder="e.g. Python Programming"
                value={form.title}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Course Thumbnail URL
              <input
                type="text"
                name="thumbnail"
                placeholder="Image URL"
                value={form.thumbnail}
                onChange={handleChange}
              />
            </label>
            <label>
              Category
              <select name="category" value={form.category} onChange={handleChange}>
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Course Description
              <textarea
                name="description"
                placeholder="Describe your course..."
                value={form.description}
                onChange={handleChange}
                rows={4}
                required
              />
            </label>
            <label>
              Skill Tags (comma-separated)
              <input
                type="text"
                name="skillTags"
                placeholder="e.g. python, programming, backend"
                value={form.skillTags.join(', ')}
                onChange={(e) =>
                  handleChange({
                    target: {
                      name: 'skillTags',
                      value: e.target.value.split(',').map((s) => s.trim()),
                    },
                  })
                }
              />
            </label>
            <label>
              Course Difficulty
              <select name="difficulty" value={form.difficulty} onChange={handleChange}>
                {SKILL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Total Duration
              <input
                type="text"
                name="totalDuration"
                placeholder="e.g. 4 Weeks, 8 Weeks"
                value={form.totalDuration}
                onChange={handleChange}
                required
              />
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                name="demoAvailable"
                checked={form.demoAvailable}
                onChange={handleChange}
              />
              Enable 5-Day Free Demo
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                name="published"
                checked={form.published}
                onChange={handleChange}
              />
              Publish Course
            </label>

            <fieldset className="level-plans-fieldset">
              <legend>Level-Based Course Structure</legend>
              {LEARNING_TRACKS.map((track) => {
                const level = form.levels[track]
                return (
                  <div key={track} className="level-plan-editor">
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={level.enabled}
                        onChange={(e) => handleLevelCheckbox(track, 'enabled', e.target.checked)}
                      />
                      <strong>{track} Level</strong>
                    </label>
                    {level.enabled ? (
                      <>
                        <label>
                          Price (₹)
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={level.price}
                            onChange={(e) => handleLevelChange(track, 'price', e.target.value)}
                            required
                          />
                        </label>
                        <label>
                          Duration
                          <input
                            type="text"
                            placeholder="e.g. 2 weeks"
                            value={level.duration}
                            onChange={(e) => handleLevelChange(track, 'duration', e.target.value)}
                            required
                          />
                        </label>
                        <label>
                          Syllabus
                          <textarea
                            rows={3}
                            placeholder="Course syllabus for this level..."
                            value={level.syllabus}
                            onChange={(e) => handleLevelChange(track, 'syllabus', e.target.value)}
                            required
                          />
                        </label>
                        {renderModuleEditor(track)}
                        {renderAssignmentEditor(track)}
                      </>
                    ) : null}
                  </div>
                )
              })}
            </fieldset>

            <div className="inline-actions">
              <button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingCourse ? 'Update Course' : 'Create Course'}
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setShowForm(false)
                  setForm(emptyCourseForm)
                  setEditingCourse(null)
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title="Course List">
        {loading ? <p>Loading courses...</p> : null}
        {!loading && courses.length === 0 ? (
          <p className="helper-text">No courses yet. Create your first course!</p>
        ) : null}
        {!loading && courses.length > 0 ? (
          <div className="courses-grid">{courses.map(renderCourseCard)}</div>
        ) : null}
      </SectionCard>
    </div>
  )
}

export default MyCoursesSection
