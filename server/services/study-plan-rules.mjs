import { AppError } from '../middleware/errors.mjs';

export const PLAN_LIMITS = {
  'full-time': { min: 60, max: 80 },
  'part-time': { min: 20, max: 40 },
};

export function getCreditLimits(planType) {
  return PLAN_LIMITS[planType];
}

export function validateSaveBody(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'INVALID_BODY', 'Request body must be a JSON object.');
  }

  const { planType, courseCodes } = body;
  if (!PLAN_LIMITS[planType]) {
    throw new AppError(400, 'INVALID_PLAN_TYPE', 'Plan type must be full-time or part-time.');
  }

  if (!Array.isArray(courseCodes)) {
    throw new AppError(400, 'INVALID_COURSE_CODES', 'courseCodes must be an array.');
  }

  for (const courseCode of courseCodes) {
    if (typeof courseCode !== 'string' || !/^[A-Z0-9]{7}$/.test(courseCode)) {
      throw new AppError(400, 'INVALID_COURSE_CODE', 'Course codes must be 7 uppercase alphanumeric characters.');
    }
  }

  if (new Set(courseCodes).size !== courseCodes.length) {
    throw new AppError(400, 'DUPLICATE_COURSE', 'The study plan contains duplicate course codes.');
  }
}

export function buildStudyPlanResponse(planType, courses) {
  const limits = getCreditLimits(planType);
  const totalCredits = courses.reduce((total, course) => total + course.credits, 0);

  return {
    planType,
    minCredits: limits.min,
    maxCredits: limits.max,
    totalCredits,
    courses,
  };
}
