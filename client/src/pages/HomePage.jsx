import CourseCatalog from '../components/CourseCatalog.jsx'
import StudyPlanPanel from '../components/StudyPlanPanel.jsx'

export default function HomePage({
  user,
  courses,
  studyPlan,
  draftPlan,
  onCreateDraft,
  onEditDraft,
  onAddCourse,
  onRemoveCourse,
  onSaveDraft,
  onCancelDraft,
  onDeletePlan,
}) {
  return (
    <main className="workspace">
      <CourseCatalog
        courses={courses}
        draftPlan={draftPlan}
        persistedPlan={studyPlan}
        onAddCourse={onAddCourse}
      />
      <StudyPlanPanel
        user={user}
        studyPlan={studyPlan}
        draftPlan={draftPlan}
        courses={courses}
        onCreateDraft={onCreateDraft}
        onEditDraft={onEditDraft}
        onRemoveCourse={onRemoveCourse}
        onSaveDraft={onSaveDraft}
        onCancelDraft={onCancelDraft}
        onDeletePlan={onDeletePlan}
      />
    </main>
  )
}
