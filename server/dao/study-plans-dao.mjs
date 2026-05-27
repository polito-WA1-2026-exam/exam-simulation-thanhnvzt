import { all, get, run, transaction } from '../db/db.mjs';
import { listCourses } from './courses-dao.mjs';
import { AppError } from '../middleware/errors.mjs';
import { buildStudyPlanResponse, getCreditLimits } from '../services/study-plan-rules.mjs';

export async function getStudyPlan(userId) {
  const plan = await get(
    'SELECT plan_type FROM study_plans WHERE user_id = ?;',
    [userId],
  );

  if (!plan) return null;

  const courses = await getPlanCourses(userId);
  return buildStudyPlanResponse(plan.plan_type, courses);
}

export async function saveStudyPlan(userId, planType, courseCodes) {
  return transaction(async () => {
    const selectedSet = new Set(courseCodes);
    const allCourses = await listCourses();
    const coursesByCode = new Map(allCourses.map((course) => [course.code, course]));
    const selectedCourses = courseCodes.map((courseCode) => coursesByCode.get(courseCode));

    for (let index = 0; index < selectedCourses.length; index += 1) {
      if (!selectedCourses[index]) {
        throw new AppError(404, 'COURSE_NOT_FOUND', `Course ${courseCodes[index]} does not exist.`, {
          courseCode: courseCodes[index],
        });
      }
    }

    validateCredits(planType, selectedCourses);
    validateIncompatibilities(selectedCourses, selectedSet);
    validatePreparatoryCourses(selectedCourses, selectedSet);
    await validateCapacity(userId, selectedCourses);

    await run(
      `INSERT INTO study_plans(user_id, plan_type, updated_at)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id) DO UPDATE SET
         plan_type = excluded.plan_type,
         updated_at = CURRENT_TIMESTAMP;`,
      [userId, planType],
    );

    await run('DELETE FROM study_plan_courses WHERE user_id = ?;', [userId]);

    for (const courseCode of courseCodes) {
      await run(
        'INSERT INTO study_plan_courses(user_id, course_code) VALUES (?, ?);',
        [userId, courseCode],
      );
    }

    return getStudyPlan(userId);
  });
}

export async function deleteStudyPlan(userId) {
  return transaction(async () => {
    await run('DELETE FROM study_plans WHERE user_id = ?;', [userId]);
  });
}

async function getPlanCourses(userId) {
  const selectedRows = await all(
    'SELECT course_code FROM study_plan_courses WHERE user_id = ?;',
    [userId],
  );
  const selectedCodes = new Set(selectedRows.map((row) => row.course_code));
  const courses = await listCourses();

  return courses.filter((course) => selectedCodes.has(course.code));
}

function validateCredits(planType, selectedCourses) {
  const { min, max } = getCreditLimits(planType);
  const totalCredits = selectedCourses.reduce((total, course) => total + course.credits, 0);

  if (totalCredits < min) {
    throw new AppError(409, 'CREDITS_TOO_LOW', `A ${planType} plan requires at least ${min} credits.`, {
      totalCredits,
      minCredits: min,
    });
  }

  if (totalCredits > max) {
    throw new AppError(409, 'CREDITS_TOO_HIGH', `A ${planType} plan cannot exceed ${max} credits.`, {
      totalCredits,
      maxCredits: max,
    });
  }
}

function validateIncompatibilities(selectedCourses, selectedSet) {
  for (const course of selectedCourses) {
    const conflictingCode = course.incompatibleCodes.find((code) => selectedSet.has(code));
    if (conflictingCode) {
      throw new AppError(
        409,
        'COURSE_INCOMPATIBLE',
        `${course.code} cannot be selected with ${conflictingCode}.`,
        { courseCode: course.code, conflictingCode },
      );
    }
  }
}

function validatePreparatoryCourses(selectedCourses, selectedSet) {
  for (const course of selectedCourses) {
    if (course.preparatoryCode && !selectedSet.has(course.preparatoryCode)) {
      throw new AppError(
        409,
        'PREPARATORY_MISSING',
        `${course.code} requires preparatory course ${course.preparatoryCode}.`,
        { courseCode: course.code, preparatoryCode: course.preparatoryCode },
      );
    }
  }
}

async function validateCapacity(userId, selectedCourses) {
  for (const course of selectedCourses) {
    if (course.maxStudents === null) continue;

    const row = await get(
      `SELECT COUNT(*) AS other_enrolled
       FROM study_plan_courses
       WHERE course_code = ?
         AND user_id <> ?;`,
      [course.code, userId],
    );

    if (row.other_enrolled >= course.maxStudents) {
      throw new AppError(
        409,
        'COURSE_FULL',
        `${course.code} has reached its maximum number of students.`,
        { courseCode: course.code, maxStudents: course.maxStudents },
      );
    }
  }
}
