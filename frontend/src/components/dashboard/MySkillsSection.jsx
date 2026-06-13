import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  LEARNING_TRACKS,
  createEmptyLevelPlans,
} from '../../constants/skillOptions'
import { useAuthContext } from '../../context/AuthContext'
import { addSkill, deleteSkill, fetchMySkills } from '../../services/skillService'

const emptyForm = {
  name: '',
  type: 'have',
  category: 'Programming',
  level: 'Beginner',
  isSwapAvailable: true,
  isPaidAvailable: false,
  levelPlans: createEmptyLevelPlans(),
}

function MySkillsSection() {
  const { token, user } = useAuthContext()
  const [skills, setSkills] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [removingId, setRemovingId] = useState(null)

  const loadSkills = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await fetchMySkills(token)
      setSkills(response.data.skills || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadSkills()
  }, [loadSkills])

  useEffect(() => {
    if (user?.category === 2 && form.type === 'want') {
      setForm((prev) => ({ ...prev, type: 'have' }))
    }
  }, [user?.category, form.type])

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    if (type === 'checkbox') {
      setForm((prev) => ({ ...prev, [name]: checked }))
      return
    }
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handlePlanChange = (track, field, value) => {
    setForm((prev) => ({
      ...prev,
      levelPlans: {
        ...prev.levelPlans,
        [track]: {
          ...prev.levelPlans[track],
          [field]: field === 'hasOnlineTest' ? value : value,
        },
      },
    }))
  }

  const handlePlanCheckbox = (track, field, checked) => {
    setForm((prev) => ({
      ...prev,
      levelPlans: {
        ...prev.levelPlans,
        [track]: { ...prev.levelPlans[track], [field]: checked },
      },
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    const payload = {
      name: form.name,
      type: user?.category === 2 ? 'have' : form.type,
      category: form.category,
      level: form.level,
    }

    if (form.type === 'have') {
      payload.isSwapAvailable = form.isSwapAvailable
      payload.isPaidAvailable = form.isPaidAvailable
      if (form.isPaidAvailable || (user?.category === 1 && form.isSwapAvailable)) {
        payload.levelPlans = form.levelPlans
      }
    }

    try {
      await addSkill(token, payload)
      setForm(emptyForm)
      setMessage('Skill added.')
      await loadSkills()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (skillId) => {
    if (!window.confirm('Remove this skill from your profile?')) return
    setRemovingId(skillId)
    setError('')
    setMessage('')
    try {
      await deleteSkill(token, skillId)
      setMessage('Skill removed.')
      await loadSkills()
    } catch (err) {
      setError(err.message)
    } finally {
      setRemovingId(null)
    }
  }

  const formatModes = (skill) => {
    const modes = []
    if (skill.isSwapAvailable) modes.push('Skill Swap')
    if (skill.isPaidAvailable) {
      if (skill.minPaidPrice) modes.push(`Paid from ₹${skill.minPaidPrice}`)
      else if (skill.price) modes.push(`Paid ₹${Number(skill.price)}`)
    }
    return modes.join(' · ') || '—'
  }

  const renderSkillItem = (skill) => (
    <li key={skill.id} className="skill-list-item">
      <span>
        <strong>{skill.name}</strong> — {skill.category}, {skill.level}
        <span className="detail-sub">{formatModes(skill)}</span>
      </span>
      <button
        type="button"
        className="secondary-btn"
        disabled={removingId === skill.id}
        onClick={() => handleRemove(skill.id)}
      >
        {removingId === skill.id ? 'Removing...' : 'Remove'}
      </button>
    </li>
  )

  const haveSkills = skills.filter((s) => s.type === 'have')
  const wantSkills = skills.filter((s) => s.type === 'want')
  const isTeaching = form.type === 'have'

  if (user?.category === 3) {
    return (
      <div className="dashboard-grid">
        <SectionCard title="My Skills">
          <p className="helper-text">
            Learners cannot add skills or teaching plans. Switch your role to Exchanger or Tutor in Overview to manage teaching or learning skills.
          </p>
        </SectionCard>
      </div>
    )
  }

  return (
    <div className="dashboard-grid">
      <SectionCard title="Add a skill">
        <p className="helper-text">
          For paid teaching, set a separate plan for <strong>Beginner</strong>,{' '}
          <strong>Intermediate</strong>, and <strong>Advanced</strong> — including what you
          teach, duration, practice/tests, and price per session.
        </p>
        <form className="auth-form dashboard-form" onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Skill name (e.g. React, Python)"
            value={form.name}
            onChange={handleChange}
            minLength={2}
            required
          />
          <label>
            Type
            <select name="type" value={form.type} onChange={handleChange}>
              <option value="have">I can teach this</option>
              {user?.category !== 2 ? (
                <option value="want">I want to learn this</option>
              ) : null}
            </select>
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
            Your expertise level
            <select name="level" value={form.level} onChange={handleChange}>
              {SKILL_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          {isTeaching ? (
            <fieldset className="exchange-mode-fieldset">
              <legend>Exchange mode</legend>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  name="isSwapAvailable"
                  checked={form.isSwapAvailable}
                  onChange={handleChange}
                />
                Available for Skill Swap (free)
              </label>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  name="isPaidAvailable"
                  checked={form.isPaidAvailable}
                  onChange={handleChange}
                />
                Available for Paid Teaching (per learning track)
              </label>
            </fieldset>
          ) : null}

          {isTeaching ? (
            <fieldset className="exchange-mode-fieldset">
              <legend>
                {user?.category === 1 && form.isSwapAvailable && !form.isPaidAvailable
                  ? 'Skill Swap plans by learning level'
                  : 'Paid plans by learning level'}
              </legend>
              <p className="helper-text">
                {user?.category === 1 && form.isSwapAvailable && !form.isPaidAvailable
                  ? 'Configure your Skill Swap plans with module details, assignments, quizzes, projects, coding questions, and practice work.'
                  : 'Enable Paid Teaching above to configure paid-level plans with module details, assignments, quizzes, projects, coding questions, and practice work.'}
              </p>

              {(form.isPaidAvailable || (user?.category === 1 && form.isSwapAvailable)) ? (
                LEARNING_TRACKS.map((track) => {
                  const plan = form.levelPlans[track]
                  return (
                    <div key={track} className="level-plan-editor">
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={plan.enabled}
                          onChange={(e) => handlePlanCheckbox(track, 'enabled', e.target.checked)}
                        />
                        <strong>{track} — offer this track</strong>
                      </label>
                      {plan.enabled ? (
                        <>
                          {!(user?.category === 1 && form.isSwapAvailable && !form.isPaidAvailable) && (
                            <label>
                              Price per session (₹)
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={plan.price}
                                onChange={(e) => handlePlanChange(track, 'price', e.target.value)}
                                required={form.isPaidAvailable}
                              />
                            </label>
                          )}
                          <label>
                            Duration to complete
                            <input
                              type="text"
                              placeholder="e.g. 4 weeks, 8 sessions"
                              value={plan.duration}
                              onChange={(e) => handlePlanChange(track, 'duration', e.target.value)}
                              required
                            />
                          </label>
                          <label>
                            What you will cover (syllabus)
                            <textarea
                              rows={3}
                              placeholder="Main teaching plan for this level..."
                              value={plan.curriculum}
                              onChange={(e) =>
                                handlePlanChange(track, 'curriculum', e.target.value)
                              }
                              required
                            />
                          </label>
                          <label>
                            Modules overview
                            <textarea
                              rows={2}
                              placeholder="Describe the modules covered in this level"
                              value={plan.modules}
                              onChange={(e) => handlePlanChange(track, 'modules', e.target.value)}
                            />
                          </label>
                          <div className="feature-checkbox-grid">
                            <label className="checkbox-row">
                              <input
                                type="checkbox"
                                checked={plan.hasAssignments}
                                onChange={(e) =>
                                  handlePlanCheckbox(track, 'hasAssignments', e.target.checked)
                                }
                              />
                              Assignments
                            </label>
                            <label className="checkbox-row">
                              <input
                                type="checkbox"
                                checked={plan.hasQuizzes}
                                onChange={(e) =>
                                  handlePlanCheckbox(track, 'hasQuizzes', e.target.checked)
                                }
                              />
                              Quizzes
                            </label>
                            <label className="checkbox-row">
                              <input
                                type="checkbox"
                                checked={plan.hasProject}
                                onChange={(e) =>
                                  handlePlanCheckbox(track, 'hasProject', e.target.checked)
                                }
                              />
                              Project work
                            </label>
                            <label className="checkbox-row">
                              <input
                                type="checkbox"
                                checked={plan.hasCodingQuestions}
                                onChange={(e) =>
                                  handlePlanCheckbox(track, 'hasCodingQuestions', e.target.checked)
                                }
                              />
                              Coding questions
                            </label>
                          </div>
                          <label>
                            Practice & extras
                            <textarea
                              rows={2}
                              placeholder="Assignments, projects, live coding, etc."
                              value={plan.practice}
                              onChange={(e) => handlePlanChange(track, 'practice', e.target.value)}
                            />
                          </label>
                          <label className="checkbox-row">
                            <input
                              type="checkbox"
                              checked={plan.hasOnlineTest}
                              onChange={(e) =>
                                handlePlanCheckbox(track, 'hasOnlineTest', e.target.checked)
                              }
                            />
                            Includes online tests / quizzes
                          </label>
                        </>
                      ) : null}
                    </div>
                  )
                })
              ) : (
                <p className="helper-text">
                  Check "Available for Paid Teaching" to configure modules and assignment options for each learning level.
                </p>
              )}
            </fieldset>
          ) : null}

          {message ? <p className="success-text">{message}</p> : null}
          {error ? <p className="error-text">{error}</p> : null}
          <button type="submit" disabled={saving}>
            {saving ? 'Adding...' : 'Add skill'}
          </button>
        </form>
      </SectionCard>

      <SectionCard title="My skills">
        {loading ? <p>Loading skills...</p> : null}
        {!loading && skills.length === 0 ? (
          <p className="helper-text">No skills yet. Add what you can teach or want to learn.</p>
        ) : null}
        {!loading && haveSkills.length > 0 ? (
          <>
            <h3 className="subsection-title">I can teach</h3>
            <ul className="skill-list">{haveSkills.map(renderSkillItem)}</ul>
          </>
        ) : null}
        {!loading && wantSkills.length > 0 ? (
          <>
            <h3 className="subsection-title">I want to learn</h3>
            <ul className="skill-list">{wantSkills.map(renderSkillItem)}</ul>
          </>
        ) : null}
      </SectionCard>
    </div>
  )
}

export default MySkillsSection
