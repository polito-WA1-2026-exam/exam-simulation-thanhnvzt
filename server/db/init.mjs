import { all, enableForeignKeys, exec, get, run } from './db.mjs';
import { hashPassword } from '../services/passwords.mjs';

const COURSE_ROWS = [
  ['02GOLOV', 'Architetture dei sistemi di elaborazione', 12, null, null],
  ['02LSEOV', 'Computer architectures', 12, null, null],
  ['01SQJOV', 'Data Science and Database Technology', 8, null, null],
  ['01SQMOV', 'Data Science e Tecnologie per le Basi di Dati', 8, null, null],
  ['01SQLOV', 'Database systems', 8, null, null],
  ['01OTWOV', 'Computer network technologies and services', 6, 3, null],
  ['02KPNOV', 'Tecnologie e servizi di rete', 6, 3, null],
  ['01TYMOV', 'Information systems security services', 12, null, null],
  ['01UDUOV', 'Sicurezza dei sistemi informativi', 12, null, null],
  ['05BIDOV', 'Ingegneria del software', 6, null, '02GOLOV'],
  ['04GSPOV', 'Software engineering', 6, null, '02LSEOV'],
  ['01UDFOV', 'Applicazioni Web I', 6, null, null],
  ['01TXYOV', 'Web Applications I', 6, 3, null],
  ['01TXSOV', 'Web Applications II', 6, null, '01TXYOV'],
  ['02GRSOV', 'Programmazione di sistema', 6, null, null],
  ['01NYHOV', 'System and device programming', 6, 3, null],
  ['01SQOOV', 'Reti Locali e Data Center', 6, null, null],
  ['01TYDOV', 'Software networking', 7, null, null],
  ['03UEWOV', 'Challenge', 5, null, null],
  ['01URROV', 'Computational intelligence', 6, null, null],
  ['01OUZPD', 'Model based software design', 4, null, null],
  ['01URSPD', 'Internet Video Streaming', 6, 2, null],
];

const INCOMPATIBLE_PAIRS = [
  ['02GOLOV', '02LSEOV'],
  ['01SQJOV', '01SQMOV'],
  ['01SQJOV', '01SQLOV'],
  ['01SQMOV', '01SQLOV'],
  ['01OTWOV', '02KPNOV'],
  ['01TYMOV', '01UDUOV'],
  ['05BIDOV', '04GSPOV'],
  ['01UDFOV', '01TXYOV'],
  ['02GRSOV', '01NYHOV'],
];

const USERS = [
  ['student1', 'Ada Lovelace', 'student1-salt'],
  ['student2', 'Grace Hopper', 'student2-salt'],
  ['student3', 'Alan Turing', 'student3-salt'],
  ['student4', 'Katherine Johnson', 'student4-salt'],
  ['student5', 'Edsger Dijkstra', 'student5-salt'],
];

const PLANS = [
  {
    username: 'student2',
    planType: 'part-time',
    courseCodes: ['02GOLOV', '05BIDOV', '01UDFOV', '01URSPD'],
  },
  {
    username: 'student3',
    planType: 'full-time',
    courseCodes: [
      '02LSEOV',
      '04GSPOV',
      '01TXYOV',
      '01TXSOV',
      '01NYHOV',
      '01SQJOV',
      '01TYMOV',
      '01URSPD',
    ],
  },
  {
    username: 'student4',
    planType: 'part-time',
    courseCodes: ['01TXYOV', '01TXSOV', '01OTWOV', '01URROV', '03UEWOV'],
  },
  {
    username: 'student5',
    planType: 'full-time',
    courseCodes: [
      '02GOLOV',
      '05BIDOV',
      '01TXYOV',
      '01TXSOV',
      '02GRSOV',
      '01OTWOV',
      '01SQMOV',
      '01TYDOV',
      '01TYMOV',
    ],
  },
];

export async function initializeDatabase() {
  await enableForeignKeys();
  await createSchema();

  const { count } = await get('SELECT COUNT(*) AS count FROM courses;');
  if (count === 0) {
    await seedDatabase();
  }
}

async function createSchema() {
  await exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      code TEXT PRIMARY KEY CHECK (length(code) = 7),
      name TEXT NOT NULL UNIQUE,
      credits INTEGER NOT NULL CHECK (credits > 0),
      max_students INTEGER CHECK (max_students IS NULL OR max_students > 0),
      preparatory_code TEXT,
      FOREIGN KEY (preparatory_code) REFERENCES courses(code)
    );

    CREATE TABLE IF NOT EXISTS course_incompatibilities (
      course_code TEXT NOT NULL,
      incompatible_code TEXT NOT NULL,
      PRIMARY KEY (course_code, incompatible_code),
      FOREIGN KEY (course_code) REFERENCES courses(code) ON DELETE CASCADE,
      FOREIGN KEY (incompatible_code) REFERENCES courses(code) ON DELETE CASCADE,
      CHECK (course_code <> incompatible_code)
    );

    CREATE TABLE IF NOT EXISTS study_plans (
      user_id INTEGER PRIMARY KEY,
      plan_type TEXT NOT NULL CHECK (plan_type IN ('full-time', 'part-time')),
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_plan_courses (
      user_id INTEGER NOT NULL,
      course_code TEXT NOT NULL,
      PRIMARY KEY (user_id, course_code),
      FOREIGN KEY (user_id) REFERENCES study_plans(user_id) ON DELETE CASCADE,
      FOREIGN KEY (course_code) REFERENCES courses(code) ON DELETE CASCADE
    );
  `);
}

async function seedDatabase() {
  for (const course of COURSE_ROWS) {
    await run(
      `INSERT INTO courses(code, name, credits, max_students, preparatory_code)
       VALUES (?, ?, ?, ?, ?);`,
      course,
    );
  }

  for (const [courseCode, incompatibleCode] of INCOMPATIBLE_PAIRS) {
    await run(
      `INSERT INTO course_incompatibilities(course_code, incompatible_code)
       VALUES (?, ?), (?, ?);`,
      [courseCode, incompatibleCode, incompatibleCode, courseCode],
    );
  }

  for (const [username, name, salt] of USERS) {
    await run(
      `INSERT INTO users(username, name, password_hash, password_salt)
       VALUES (?, ?, ?, ?);`,
      [username, name, hashPassword('password', salt), salt],
    );
  }

  const userRows = await all('SELECT id, username FROM users;');
  const userIds = new Map(userRows.map((user) => [user.username, user.id]));

  for (const plan of PLANS) {
    const userId = userIds.get(plan.username);
    await run(
      'INSERT INTO study_plans(user_id, plan_type) VALUES (?, ?);',
      [userId, plan.planType],
    );

    for (const courseCode of plan.courseCodes) {
      await run(
        'INSERT INTO study_plan_courses(user_id, course_code) VALUES (?, ?);',
        [userId, courseCode],
      );
    }
  }
}
