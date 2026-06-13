import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { SKILL_CATEGORIES } from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { createCourse, fetchMyCourses } from '../../services/courseService'

const emptyLevel = {
  levelName: 'Beginner',
  price: '',
  duration: '',
  modules: [''],
  assignments: [''],
  quizzes: [''],
  resources: [{ title: '', videoUrl: '', notesUrl: '' }],
}

const emptyForm = {
  courseTitle: '',
  description: '',
  category: 'Programming',
  levels: [emptyLevel],
}

function TutorCoursesSection() {
  const { token } = useAuthContext()
  const [form, setForm] = useState(emptyForm)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadCourses = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await fetchMyCourses(token)
      setCourses(response.data.courses || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadCourses()
  }, [loadCourses])

  const updateForm = (updates) => setForm((prev) => ({ ...prev, ...updates }))

  const setLevelField = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.map((level, idx) =>
        idx === index
          ? {
              ...level,
              [field]: value,
            }
          : level,
      ),
    }))
  }

  const updateLevelArrayItem = (levelIndex, fieldName, itemIndex, value) => {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.map((level, idx) => {
        if (idx !== levelIndex) return level
        return {
          ...level,
          [fieldName]: level[fieldName].map((item, itemIdx) =>
            itemIdx === itemIndex ? value : item,
          ),
        }
      }),
    }))
  }

  const addLevel = () => {
    setForm((prev) => ({
      ...prev,
      levels: [...prev.levels, { ...emptyLevel, levelName: `Level ${prev.levels.length + 1}` }],
    }))
  }

  const removeLevel = (index) => {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.filter((_, idx) => idx !== index),
    }))
  }

  const addLevelItem = (levelIndex, fieldName) => {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.map((level, idx) =>
        idx === levelIndex
          ? { ...level, [fieldName]: [...level[fieldName], fieldName === 'resources' ? { title: '', videoUrl: '', notesUrl: '' } : ''] }
          : level,
      ),
    }))
  }

  const removeLevelItem = (levelIndex, fieldName, itemIndex) => {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.map((level, idx) =>
        idx === levelIndex
          ? {
              ...level,
              [fieldName]: level[fieldName].filter((_, itemIdx) => itemIdx !== itemIndex),
            }
          : level,
      ),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await createCourse(token, {
        courseTitle: form.courseTitle,
        description: form.description,
        category: form.category,
        levels: form.levels.map((level) => ({
          ...level,
          price: Number(level.price) || 0,
          modules: level.modules.filter(Boolean),
          assignments: level.assignments.filter(Boolean),
          quizzes: level.quizzes.filter(Boolean),
          resources: Array.isArray(level.resources)
            ? level.resources.map((resource) => ({
                title: resource.title || '',
                videoUrl: resource.videoUrl || '',
                notesUrl: resource.notesUrl || '',
              }))
            : [],
        })),
      })
      setForm(emptyForm)
      setMessage('Course created. Add more levels or edit it later.')
      await loadCourses()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dashboard-grid">
      <SectionCard title="Add a course">
        <p className="helper-text">
          Create your course structure here. Add title, description, category, and one or more levels.
          Each level can include modules, assignments, quizzes, pricing, duration, and resource links.
        </p>
        <form className="auth-form dashboard-form" onSubmit={handleSubmit}>
          <input
            type="text"
            name="courseTitle"
            placeholder="Course title (e.g. Python Programming)"
            value={form.courseTitle}
            onChange={(e) => updateForm({ courseTitle: e.target.value })}
            minLength={2}
            required
          />
          <label>
            Category
            <select
              name="category"
              value={form.category}
              onChange={(e) => updateForm({ category: e.target.value })}
            >
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
          <label>
            Description
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => updateForm({ description: e.target.value })}
              placeholder="Describe the course and what learners will gain"
            />
          </label>

          <div className="course-levels-panel">
            {form.levels.map((level, levelIndex) => (
              <fieldset key={levelIndex} className="course-level-fieldset">
                <legend>
                  Level {levelIndex + 1}: {level.levelName}
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => removeLevel(levelIndex)}
                  >
                    Remove
                  </button>
                </legend>
                <label>
                  Level name
                  <input
                    type="text"
                    value={level.levelName}
                    onChange={(e) => setLevelField(levelIndex, 'levelName', e.target.value)}
                    required
                  />
                </label>
                <label>
                  Price (₹)
                  <input
                    type="number"
                    min="0"
                    value={level.price}
                    onChange={(e) => setLevelField(levelIndex, 'price', e.target.value)}
                    required
                  />
                </label>
                <label>
                  Duration
                  <input
                    type="text"
                    value={level.duration}
                    onChange={(e) => setLevelField(levelIndex, 'duration', e.target.value)}
                    placeholder="e.g. 4 weeks"
                  />
                </label>
                <div className="nested-list-panel">
                  <h4>Modules</h4>
                  {level.modules.map((module, itemIndex) => (
                    <div key={itemIndex} className="nested-list-item">
                      <input
                        type="text"
                        value={module}
                        onChange={(e) => updateLevelArrayItem(levelIndex, 'modules', itemIndex, e.target.value)}
                        placeholder="Module title"
                      />
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => removeLevelItem(levelIndex, 'modules', itemIndex)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addLevelItem(levelIndex, 'modules')}>
                    + Add module
                  </button>
                </div>
                <div className="nested-list-panel">
                  <h4>Assignments</h4>
                  {level.assignments.map((assignment, itemIndex) => (
                    <div key={itemIndex} className="nested-list-item">
                      <input
                        type="text"
                        value={assignment}
                        onChange={(e) => updateLevelArrayItem(levelIndex, 'assignments', itemIndex, e.target.value)}
                        placeholder="Assignment title"
                      />
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => removeLevelItem(levelIndex, 'assignments', itemIndex)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addLevelItem(levelIndex, 'assignments')}>
                    + Add assignment
                  </button>
                </div>
                <div className="nested-list-panel">
                  <h4>Quizzes</h4>
                  {level.quizzes.map((quiz, itemIndex) => (
                    <div key={itemIndex} className="nested-list-item">
                      <input
                        type="text"
                        value={quiz}
                        onChange={(e) => updateLevelArrayItem(levelIndex, 'quizzes', itemIndex, e.target.value)}
                        placeholder="Quiz title"
                      />
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => removeLevelItem(levelIndex, 'quizzes', itemIndex)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addLevelItem(levelIndex, 'quizzes')}>
                    + Add quiz
                  </button>
                </div>
                <div className="nested-list-panel">
                  <h4>Resources</h4>
                  {level.resources.map((resource, itemIndex) => (
                    <div key={itemIndex} className="resource-item">
                      <input
                        type="text"
                        value={resource.title}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            levels: prev.levels.map((lvl, idx) =>
                              idx === levelIndex
                                ? {
                                    ...lvl,
                                    resources: lvl.resources.map((res, rIdx) =>
                                      rIdx === itemIndex
                                        ? { ...res, title: e.target.value }
                                        : res,
                                    ),
                                  }
                                : lvl,
                            ),
                          }))
                        }
                        placeholder="Resource title"
                      />
                      <input
                        type="text"
                        value={resource.videoUrl}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            levels: prev.levels.map((lvl, idx) =>
                              idx === levelIndex
                                ? {
                                    ...lvl,
                                    resources: lvl.resources.map((res, rIdx) =>
                                      rIdx === itemIndex
                                        ? { ...res, videoUrl: e.target.value }
                                        : res,
                                    ),
                                  }
                                : lvl,
                            ),
                          }))
                        }
                        placeholder="Video URL"
                      />
                      <input
                        type="text"
                        value={resource.notesUrl}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            levels: prev.levels.map((lvl, idx) =>
                              idx === levelIndex
                                ? {
                                    ...lvl,
                                    resources: lvl.resources.map((res, rIdx) =>
                                      rIdx === itemIndex
                                        ? { ...res, notesUrl: e.target.value }
                                        : res,
                                    ),
                                  }
                                : lvl,
                            ),
                          }))
                        }
                        placeholder="Notes URL"
                      />
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => removeLevelItem(levelIndex, 'resources', itemIndex)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addLevelItem(levelIndex, 'resources')}>
                    + Add resource
                  </button>
                </div>
              </fieldset>
            ))}
          </div>

          <div className="inline-actions">
            <button type="button" onClick={addLevel} className="secondary-btn">
              + Add level
            </button>
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save course'}
            </button>
          </div>
          {message ? <p className="success-text">{message}</p> : null}
          {error ? <p className="error-text">{error}</p> : null}
        </form>
      </SectionCard>

      <SectionCard title="My courses">
        {loading ? <p>Loading courses...</p> : null}
        {!loading && courses.length === 0 ? (
          <p className="helper-text">
            No courses created yet. Add your first course above and define each level with modules,
            assignments, quizzes, and pricing.
          </p>
        ) : null}
        {!loading && courses.length > 0 ? (
          <ul className="skill-list">
            {courses.map((course) => (
              <li key={course.id} className="skill-list-item">
                <span>
                  <strong>{course.courseTitle}</strong> — {course.category}
                  <span className="detail-sub">{course.levels?.length || 0} levels</span>
                </span>
                <div>
                  {course.levels?.map((level, idx) => (
                    <p key={idx} className="detail-sub">
                      {level.levelName}: ₹{level.price} · {level.duration}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </SectionCard>
    </div>
  )
}

export default TutorCoursesSection
