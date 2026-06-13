import { useState } from 'react'
import {
  scheduleBookingSession,
  scheduleRequestSession,
  setBookingRecordingMode,
  setRequestRecordingMode,
  uploadBookingRecording,
  uploadRequestRecording,
} from '../../services/sessionService'

function formatSessionTime(value) {
  if (!value) return null
  return new Date(value).toLocaleString()
}

function toDatetimeLocalValue(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function SessionPanel({ entity, entityType, currentUserId, token, onUpdated }) {
  const isTeacher =
    entityType === 'request'
      ? entity.receiverId === currentUserId
      : entity.teacherId === currentUserId

  const [scheduleInput, setScheduleInput] = useState(toDatetimeLocalValue(entity.scheduledAt))
  const [recordingTitle, setRecordingTitle] = useState(entity.recordingTitle || '')
  const [recordingDescription, setRecordingDescription] = useState(entity.recordingDescription || '')
  const [recordingFile, setRecordingFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const applyUpdate = (updated) => {
    if (updated) onUpdated?.(updated)
    if (updated?.scheduledAt) {
      setScheduleInput(toDatetimeLocalValue(updated.scheduledAt))
    }
    if (updated?.recordingTitle) setRecordingTitle(updated.recordingTitle)
  }

  const run = async (fn, successMsg) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const res = await fn()
      const key = entityType === 'request' ? 'request' : 'booking'
      applyUpdate(res.data[key])
      setMessage(successMsg)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleSchedule = () => {
    if (!scheduleInput) {
      setError('Pick a date and time for the live session')
      return
    }
    const scheduledAt = new Date(scheduleInput).toISOString()
    if (entityType === 'request') {
      return run(
        () => scheduleRequestSession(token, entity.id, scheduledAt),
        'Live session scheduled.',
      )
    }
    return run(
      () => scheduleBookingSession(token, entity.id, scheduledAt),
      'Live session scheduled.',
    )
  }

  const handleRecordingMode = () => {
    if (entityType === 'request') {
      return run(
        () => setRequestRecordingMode(token, entity.id),
        'You can upload a recorded lecture below.',
      )
    }
    return run(
      () => setBookingRecordingMode(token, entity.id),
      'You can upload a recorded lecture below.',
    )
  }

  const handleUpload = () => {
    if (!recordingFile) {
      setError('Choose a video file to upload')
      return
    }
    const formData = new FormData()
    formData.append('recording', recordingFile)
    if (recordingTitle.trim()) formData.append('recordingTitle', recordingTitle.trim())
    if (recordingDescription.trim()) {
      formData.append('recordingDescription', recordingDescription.trim())
    }
    if (entityType === 'request') {
      return run(
        () => uploadRequestRecording(token, entity.id, formData),
        'Recording uploaded. Your learner can watch anytime.',
      )
    }
    return run(
      () => uploadBookingRecording(token, entity.id, formData),
      'Recording uploaded. Your learner can watch anytime.',
    )
  }

  const showLive =
    entity.sessionMode === 'live' || (!entity.sessionMode && !entity.recordingUrl)
  const scheduledLabel = formatSessionTime(entity.scheduledAt || entity.schedule)

  return (
    <section className="session-panel">
      <h4 className="session-panel-title">Session</h4>
      <p className="helper-text session-panel-intro">
        {isTeacher
          ? 'Set a fixed time for a live video call, or upload a recording if you cannot join live.'
          : 'Join the live session at the scheduled time, or watch the recording anytime.'}
      </p>

      {message ? <p className="success-text">{message}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      {showLive && scheduledLabel ? (
        <p className="session-scheduled">
          <strong>Live at:</strong> {scheduledLabel}
          {entity.scheduledPassed && !entity.recordingUrl ? (
            <span className="session-missed"> — scheduled time has passed</span>
          ) : null}
        </p>
      ) : null}

      {entityType === 'booking' && entity.isDemoActive && !isTeacher ? (
        <p className="helper-text demo-module-hint">
          Free demo active — {entity.demoDaysRemaining} day(s) left. Module 1 is open; pay after
          demo to unlock the full course.
        </p>
      ) : null}

      {!isTeacher && entity.joinBlockedMessage ? (
        <p className="error-text payment-pending-banner">{entity.joinBlockedMessage}</p>
      ) : null}

      {entity.meetingLink && showLive ? (
        <p>
          {entity.canJoinSession === false && !isTeacher ? (
            <span className="helper-text">Join live session is locked until payment is complete.</span>
          ) : entity.canJoinLive || !entity.scheduledAt ? (
            <a
              className="session-join-btn"
              href={entity.meetingLink}
              target="_blank"
              rel="noreferrer"
            >
              Join live session
            </a>
          ) : (
            <span className="helper-text">
              Join link opens 15 minutes before the scheduled time.
            </span>
          )}
        </p>
      ) : null}

      {entity.recordingUrl ? (
        <div className="session-recording-block">
          <h5>{entity.recordingTitle || 'Recorded lecture'}</h5>
          {entity.recordingDescription ? (
            <p className="helper-text">{entity.recordingDescription}</p>
          ) : null}
          <video className="session-video" controls src={entity.recordingUrl}>
            <track kind="captions" />
          </video>
          <p className="helper-text">Watch anytime — no fixed schedule required.</p>
        </div>
      ) : null}

      {isTeacher ? (
        <div className="session-teacher-tools">
          {showLive && !entity.recordingUrl ? (
            <div className="session-schedule-form">
              <label>
                Schedule live session
                <input
                  type="datetime-local"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  disabled={busy}
                />
              </label>
              <button type="button" disabled={busy} onClick={handleSchedule}>
                {busy ? 'Saving...' : 'Save schedule'}
              </button>
            </div>
          ) : null}

          {showLive && entity.canUploadRecording && !entity.recordingUrl ? (
            <button
              type="button"
              className="secondary-btn session-fallback-btn"
              disabled={busy}
              onClick={handleRecordingMode}
            >
              I&apos;m not available — upload recording instead
            </button>
          ) : null}

          {(entity.sessionMode === 'recorded' || entity.canUploadRecording) &&
          !entity.recordingUrl ? (
            <div className="session-upload-form">
              <h5>Upload recorded lecture</h5>
              <label>
                Title
                <input
                  type="text"
                  value={recordingTitle}
                  onChange={(e) => setRecordingTitle(e.target.value)}
                  placeholder="e.g. Week 1 — Guitar basics"
                  disabled={busy}
                />
              </label>
              <label>
                Notes (optional)
                <textarea
                  value={recordingDescription}
                  onChange={(e) => setRecordingDescription(e.target.value)}
                  rows={2}
                  disabled={busy}
                />
              </label>
              <label>
                Video file (MP4, WebM, MOV — max 150MB)
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => setRecordingFile(e.target.files?.[0] || null)}
                  disabled={busy}
                />
              </label>
              <button type="button" disabled={busy || !recordingFile} onClick={handleUpload}>
                {busy ? 'Uploading...' : 'Upload recording'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export default SessionPanel
