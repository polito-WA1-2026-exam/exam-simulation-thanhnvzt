import {
  getCreditRange,
  getRemoveEligibility,
  getTotalCredits,
  PLAN_LIMITS,
  validateDraftPlan,
} from '../utils/planRules.js'

export default function StudyPlanPanel({
  user,
  studyPlan,
  draftPlan,
  courses,
  onCreateDraft,
  onEditDraft,
  onRemoveCourse,
  onSaveDraft,
  onCancelDraft,
  onDeletePlan,
}) {
  if (!user) {
    return (
      <aside className="plan-panel">
        <h2>Study plan</h2>
        <p className="muted">Login to create and edit your study plan.</p>
      </aside>
    )
  }

  const activePlan = draftPlan ?? studyPlan

  return (
    <aside className="plan-panel" aria-labelledby="plan-title">
      <div className="panel-header">
        <div>
          <h2 id="plan-title">Study plan</h2>
          <p className="muted">{draftPlan ? 'Editing draft' : 'Persisted copy'}</p>
        </div>
      </div>

      {!activePlan ? (
        <PlanCreateControls onCreateDraft={onCreateDraft} />
      ) : (
        <>
          <PlanSummary plan={activePlan} isDraft={Boolean(draftPlan)} />
          <SelectedCourseList
            plan={activePlan}
            isEditing={Boolean(draftPlan)}
            allCourses={courses}
            onRemoveCourse={onRemoveCourse}
          />
          <PlanActionBar
            hasPersistedPlan={Boolean(studyPlan)}
            isEditing={Boolean(draftPlan)}
            draftPlan={draftPlan}
            onEditDraft={onEditDraft}
            onSaveDraft={onSaveDraft}
            onCancelDraft={onCancelDraft}
            onDeletePlan={onDeletePlan}
          />
        </>
      )}
    </aside>
  )
}

function PlanCreateControls({ onCreateDraft }) {
  return (
    <div className="create-plan">
      <p>No study plan has been created yet.</p>
      <div className="choice-grid">
        {Object.entries(PLAN_LIMITS).map(([planType, limits]) => (
          <button
            type="button"
            className="plan-choice"
            key={planType}
            onClick={() => onCreateDraft(planType)}
          >
            <strong>{limits.label}</strong>
            <span>{limits.min}-{limits.max} credits</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function PlanSummary({ plan, isDraft }) {
  const range = getCreditRange(plan.planType)
  const totalCredits = getTotalCredits(plan.courses)
  const isInsideRange = totalCredits >= range.min && totalCredits <= range.max

  return (
    <div className={`plan-summary ${isInsideRange ? 'summary-ok' : 'summary-warning'}`}>
      <div>
        <strong>{range.label} plan</strong>
        <span>{isDraft ? 'Draft' : 'Saved'}</span>
      </div>
      <div>
        <strong>{totalCredits}</strong>
        <span>credits / allowed {range.min}-{range.max}</span>
      </div>
    </div>
  )
}

function SelectedCourseList({ plan, isEditing, allCourses, onRemoveCourse }) {
  if (plan.courses.length === 0) {
    return <p className="empty-state">No courses selected yet.</p>
  }

  return (
    <ul className="selected-list">
      {plan.courses.map((course) => {
        const removeEligibility = isEditing
          ? getRemoveEligibility(course.code, plan, allCourses)
          : { canRemove: false, reason: '' }

        return (
          <li key={course.code}>
            <div>
              <code>{course.code}</code>
              <span>{course.name}</span>
              <small>{course.credits} credits</small>
            </div>
            {isEditing ? (
              <button
                type="button"
                className="button button-small button-danger"
                disabled={!removeEligibility.canRemove}
                title={removeEligibility.reason}
                onClick={() => onRemoveCourse(course.code)}
              >
                Remove
              </button>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function PlanActionBar({
  hasPersistedPlan,
  isEditing,
  draftPlan,
  onEditDraft,
  onSaveDraft,
  onCancelDraft,
  onDeletePlan,
}) {
  if (!isEditing) {
    return (
      <div className="action-bar">
        <button type="button" className="button button-primary" onClick={onEditDraft}>
          Edit
        </button>
        <button type="button" className="button button-danger" onClick={onDeletePlan}>
          Delete
        </button>
      </div>
    )
  }

  const validation = validateDraftPlan(draftPlan)

  return (
    <div className="action-stack">
      {!validation.valid ? <p className="validation-note">{validation.message}</p> : null}
      <div className="action-bar">
        <button
          type="button"
          className="button button-primary"
          disabled={!validation.valid}
          onClick={onSaveDraft}
        >
          Save
        </button>
        <button type="button" className="button button-secondary" onClick={onCancelDraft}>
          Cancel
        </button>
        {hasPersistedPlan ? (
          <button type="button" className="button button-danger" onClick={onDeletePlan}>
            Delete
          </button>
        ) : null}
      </div>
    </div>
  )
}
