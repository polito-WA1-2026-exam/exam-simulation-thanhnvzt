import { useMemo, useState } from 'react'
import { getAddEligibility, getCourseByCode } from '../utils/planRules.js'

export default function CourseCatalog({ courses, draftPlan, persistedPlan, onAddCourse }) {
  const [expandedCodes, setExpandedCodes] = useState(() => new Set())
  const selectedCodes = useMemo(
    () => new Set((draftPlan?.courses ?? persistedPlan?.courses ?? []).map((course) => course.code)),
    [draftPlan, persistedPlan],
  )

  function toggleExpanded(courseCode) {
    setExpandedCodes((current) => {
      const next = new Set(current)
      if (next.has(courseCode)) next.delete(courseCode)
      else next.add(courseCode)
      return next
    })
  }

  return (
    <section className="catalog-section" aria-labelledby="catalog-title">
      <div className="section-heading">
        <div>
          <h1 id="catalog-title">Course catalog</h1>
          <p>All university courses sorted alphabetically by name.</p>
        </div>
        <span className="count-badge">{courses.length} courses</span>
      </div>

      <div className="table-wrap">
        <table className="course-table">
          <thead>
            <tr>
              <th aria-label="Expand details"></th>
              <th>Code</th>
              <th>Name</th>
              <th>Credits</th>
              <th>Students</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => {
              const isExpanded = expandedCodes.has(course.code)
              const isSelected = selectedCodes.has(course.code)
              const eligibility = getAddEligibility(course, draftPlan, courses, persistedPlan)

              return (
                <CourseRow
                  key={course.code}
                  course={course}
                  isExpanded={isExpanded}
                  isSelected={isSelected}
                  isEditing={Boolean(draftPlan)}
                  eligibility={eligibility}
                  allCourses={courses}
                  onToggleExpanded={toggleExpanded}
                  onAddCourse={onAddCourse}
                />
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function CourseRow({
  course,
  isExpanded,
  isSelected,
  isEditing,
  eligibility,
  allCourses,
  onToggleExpanded,
  onAddCourse,
}) {
  const status = !isEditing && !isSelected
    ? 'Catalog'
    : isSelected ? 'Selected' : eligibility.canAdd ? 'Available' : eligibility.reason
  const statusClass = isSelected
    ? 'status-selected'
    : eligibility.canAdd || !isEditing ? 'status-ok' : 'status-blocked'

  return (
    <>
      <tr className={isSelected ? 'selected-row' : ''}>
        <td>
          <button
            type="button"
            className="icon-button"
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${course.code}`}
            onClick={() => onToggleExpanded(course.code)}
          >
            {isExpanded ? '-' : '+'}
          </button>
        </td>
        <td><code>{course.code}</code></td>
        <td>{course.name}</td>
        <td>{course.credits}</td>
        <td>{course.maxStudents === null ? course.enrolledStudents : `${course.enrolledStudents} / ${course.maxStudents}`}</td>
        <td>
          <span className={`status ${statusClass}`}>
            {status}
          </span>
        </td>
        <td>
          {isEditing && !isSelected ? (
            <button
              type="button"
              className="button button-small"
              disabled={!eligibility.canAdd}
              title={eligibility.reason}
              onClick={() => onAddCourse(course)}
            >
              Add
            </button>
          ) : (
            <span className="muted">{isSelected ? 'In plan' : '-'}</span>
          )}
        </td>
      </tr>
      {isExpanded ? (
        <tr className="details-row">
          <td></td>
          <td colSpan="6">
            <CourseConstraintDetails course={course} allCourses={allCourses} />
          </td>
        </tr>
      ) : null}
    </>
  )
}

function CourseConstraintDetails({ course, allCourses }) {
  const incompatibleCourses = course.incompatibleCodes.map((code) => getCourseByCode(allCourses, code))
  const preparatoryCourse = course.preparatoryCode ? getCourseByCode(allCourses, course.preparatoryCode) : null
  const hasNoConstraints = incompatibleCourses.length === 0 && !preparatoryCourse

  if (hasNoConstraints) {
    return <div className="constraints">No constraints for this course.</div>
  }

  return (
    <div className="constraints">
      {incompatibleCourses.length > 0 ? (
        <p>
          <strong>Incompatible:</strong>{' '}
          {incompatibleCourses.map((incompatibleCourse, index) => (
            <span key={course.incompatibleCodes[index]}>
              {incompatibleCourse?.code ?? course.incompatibleCodes[index]}
              {incompatibleCourse ? ` - ${incompatibleCourse.name}` : ''}
              {index < incompatibleCourses.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      ) : null}
      {preparatoryCourse ? (
        <p>
          <strong>Preparatory:</strong> {preparatoryCourse.code} - {preparatoryCourse.name}
        </p>
      ) : null}
    </div>
  )
}
