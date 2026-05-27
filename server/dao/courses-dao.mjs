import { all } from '../db/db.mjs';

export function mapCourseRow(row, incompatibleCodes = []) {
  return {
    code: row.code,
    name: row.name,
    credits: row.credits,
    maxStudents: row.max_students,
    enrolledStudents: row.enrolled_students ?? 0,
    preparatoryCode: row.preparatory_code,
    incompatibleCodes,
  };
}

export async function listCourses() {
  const courseRows = await all(`
    SELECT
      c.code,
      c.name,
      c.credits,
      c.max_students,
      c.preparatory_code,
      COUNT(spc.user_id) AS enrolled_students
    FROM courses c
    LEFT JOIN study_plan_courses spc ON spc.course_code = c.code
    GROUP BY c.code
    ORDER BY c.name COLLATE NOCASE ASC;
  `);

  const incompatibilityRows = await all(`
    SELECT course_code, incompatible_code
    FROM course_incompatibilities
    ORDER BY incompatible_code COLLATE NOCASE ASC;
  `);

  const byCourse = new Map();
  for (const row of incompatibilityRows) {
    const current = byCourse.get(row.course_code) ?? [];
    current.push(row.incompatible_code);
    byCourse.set(row.course_code, current);
  }

  return courseRows.map((row) => mapCourseRow(row, byCourse.get(row.code) ?? []));
}

export async function listCoursesByCodes(courseCodes) {
  if (courseCodes.length === 0) return [];

  const placeholders = courseCodes.map(() => '?').join(', ');
  const rows = await all(
    `SELECT
       code,
       name,
       credits,
       max_students,
       preparatory_code,
       0 AS enrolled_students
     FROM courses
     WHERE code IN (${placeholders});`,
    courseCodes,
  );

  const incompatibilityRows = await all(
    `SELECT course_code, incompatible_code
     FROM course_incompatibilities
     WHERE course_code IN (${placeholders});`,
    courseCodes,
  );

  const byCourse = new Map();
  for (const row of incompatibilityRows) {
    const current = byCourse.get(row.course_code) ?? [];
    current.push(row.incompatible_code);
    byCourse.set(row.course_code, current);
  }

  return rows.map((row) => mapCourseRow(row, byCourse.get(row.code) ?? []));
}
