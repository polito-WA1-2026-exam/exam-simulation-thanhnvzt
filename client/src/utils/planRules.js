export const PLAN_LIMITS = {
  'full-time': { min: 60, max: 80, label: 'Full-time' },
  'part-time': { min: 20, max: 40, label: 'Part-time' },
}

export function getCreditRange(planType) {
  return PLAN_LIMITS[planType]
}

export function getTotalCredits(courses) {
  return courses.reduce((total, course) => total + course.credits, 0)
}

export function getCourseByCode(courses, code) {
  return courses.find((course) => course.code === code)
}

export function getAddEligibility(course, draftPlan, allCourses, persistedPlan) {
  if (!draftPlan) {
    return { canAdd: false, reason: 'Create or edit a study plan first.' }
  }

  const selectedCodes = new Set(draftPlan.courses.map((selected) => selected.code))
  const persistedCodes = new Set((persistedPlan?.courses ?? []).map((selected) => selected.code))
  const range = getCreditRange(draftPlan.planType)
  const totalCredits = getTotalCredits(draftPlan.courses)

  if (selectedCodes.has(course.code)) {
    return { canAdd: false, reason: 'Already selected.' }
  }

  if (totalCredits + course.credits > range.max) {
    return { canAdd: false, reason: `Adding this course would exceed ${range.max} credits.` }
  }

  if (course.preparatoryCode && !selectedCodes.has(course.preparatoryCode)) {
    const preparatory = getCourseByCode(allCourses, course.preparatoryCode)
    return {
      canAdd: false,
      reason: `Requires ${preparatory?.name ?? course.preparatoryCode} (${course.preparatoryCode}).`,
    }
  }

  const conflict = course.incompatibleCodes.find((code) => selectedCodes.has(code))
  if (conflict) {
    const conflictingCourse = getCourseByCode(allCourses, conflict)
    return {
      canAdd: false,
      reason: `Incompatible with ${conflictingCourse?.name ?? conflict} (${conflict}).`,
    }
  }

  const hasReservedSeat = persistedCodes.has(course.code)
  if (course.maxStudents !== null && course.enrolledStudents >= course.maxStudents && !hasReservedSeat) {
    return { canAdd: false, reason: 'Course is full.' }
  }

  return { canAdd: true, reason: 'Available.' }
}

export function getRemoveEligibility(courseCode, draftPlan, allCourses) {
  const dependentCourse = draftPlan.courses.find((course) => course.preparatoryCode === courseCode)

  if (dependentCourse) {
    const required = getCourseByCode(allCourses, courseCode)
    return {
      canRemove: false,
      reason: `Cannot remove ${required?.name ?? courseCode} because ${dependentCourse.name} requires it.`,
    }
  }

  return { canRemove: true, reason: 'Removable.' }
}

export function validateDraftPlan(draftPlan) {
  if (!draftPlan) return { valid: false, message: 'No draft study plan is active.' }

  const range = getCreditRange(draftPlan.planType)
  const totalCredits = getTotalCredits(draftPlan.courses)

  if (totalCredits < range.min) {
    return {
      valid: false,
      message: `${range.label} plans require at least ${range.min} credits.`,
    }
  }

  if (totalCredits > range.max) {
    return {
      valid: false,
      message: `${range.label} plans cannot exceed ${range.max} credits.`,
    }
  }

  return { valid: true, message: 'Draft is valid.' }
}

export function clonePlan(plan) {
  if (!plan) return null
  return {
    ...plan,
    courses: plan.courses.map((course) => ({ ...course })),
  }
}
