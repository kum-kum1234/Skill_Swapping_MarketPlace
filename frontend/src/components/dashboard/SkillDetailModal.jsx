import { LEARNING_TRACKS, parseLevelPlans, USER_CATEGORIES } from '../../constants/skillOptions'

function TrackCard({ track, plan, onBookPaid, onSwap, canSwap }) {
  if (!plan?.enabled || !plan.price) return null

  return (
    <article className="track-card">
      <header className="track-card-header">
        <h4>{track} track</h4>
        <span className="mode-badge mode-paid">₹{plan.price}/session</span>
      </header>

      {plan.duration ? (
        <p className="track-meta">
          <strong>Duration:</strong> {plan.duration}
        </p>
      ) : null}

      {plan.curriculum ? (
        <div className="track-block">
          <strong>What you will learn</strong>
          <p className="profile-bio">{plan.curriculum}</p>
        </div>
      ) : null}

      {plan.modules ? (
        <div className="track-block">
          <strong>Modules</strong>
          <p className="profile-bio">{plan.modules}</p>
        </div>
      ) : null}

      <div className="feature-badge-row">
        {plan.hasAssignments ? (
          <span className="mode-badge mode-feature">Assignments</span>
        ) : null}
        {plan.hasQuizzes ? <span className="mode-badge mode-feature">Quizzes</span> : null}
        {plan.hasProject ? <span className="mode-badge mode-feature">Project</span> : null}
        {plan.hasCodingQuestions ? (
          <span className="mode-badge mode-feature">Coding questions</span>
        ) : null}
        {plan.hasOnlineTest ? (
          <span className="mode-badge mode-swap">Includes online tests / quizzes</span>
        ) : null}
      </div>

      {plan.practice ? (
        <div className="track-block">
          <strong>Practice & assessments</strong>
          <p className="profile-bio">{plan.practice}</p>
        </div>
      ) : null}

      <div className="inline-actions">
        {onBookPaid ? (
          <button type="button" onClick={() => onBookPaid(track, plan)}>
            Book paid — {track} (₹{plan.price})
          </button>
        ) : null}
        {canSwap && onSwap ? (
          <button type="button" className="secondary-btn" onClick={onSwap}>
            Send swap request (free)
          </button>
        ) : null}
      </div>
    </article>
  )
}

function SkillDetailModal({
  skill,
  onClose,
  onBookPaid,
  onSwap,
  canSendSwap = true,
}) {
  if (!skill) return null

  const plans = parseLevelPlans(skill.levelPlans)
  const hasPaidTracks = plans && LEARNING_TRACKS.some((t) => plans[t]?.enabled && plans[t].price > 0)

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="modal-panel modal-panel-wide"
        role="dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="request-detail-header">
          <div>
            <h3>{skill.name}</h3>
            <p className="helper-text">
              {skill.category} · taught by {skill.user?.name} (
              {USER_CATEGORIES[skill.user?.category]}) · Rating {skill.user?.rating ?? 0}
            </p>
          </div>
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
        </header>

        {skill.user?.bio ? <p className="profile-bio">{skill.user.bio}</p> : null}

        <div className="mode-badges">
          {skill.isSwapAvailable ? (
            <span className="mode-badge mode-swap">Skill Swap Available (free)</span>
          ) : null}
          {skill.isPaidAvailable && hasPaidTracks ? (
            <span className="mode-badge mode-paid">
              Paid from ₹{skill.minPaidPrice ?? '—'}/session
            </span>
          ) : null}
        </div>

        {hasPaidTracks ? (
          <>
            <p className="helper-text">
              Choose the level you want to learn. Each track has its own syllabus, duration,
              practice work, and price. Paid bookings include a <strong>10-day free demo</strong>{' '}
              before payment.
            </p>
            <div className="track-grid">
              {LEARNING_TRACKS.map((track) => (
                <TrackCard
                  key={track}
                  track={track}
                  plan={plans[track]}
                  onBookPaid={onBookPaid}
                  onSwap={onSwap}
                  canSwap={canSendSwap && skill.isSwapAvailable}
                />
              ))}
            </div>
          </>
        ) : skill.isPaidAvailable ? (
          <p className="helper-text">Paid plan details are not published yet.</p>
        ) : null}

        {skill.isSwapAvailable && !hasPaidTracks ? (
          <div className="inline-actions">
            <button type="button" onClick={onSwap}>
              Send swap request (free)
            </button>
          </div>
        ) : null}
      </section>
    </div>
  )
}

export default SkillDetailModal
