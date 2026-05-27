# Domain Model and Database

## Domain Entities

### User

Represents a student who can authenticate and own one study plan.

Fields:

- `id`
- `username`
- `name`
- `passwordHash`
- `passwordSalt`

The user table should not store the selected courses directly.

### Course

Represents one university course.

Fields:

- `code`
- `name`
- `credits`
- `maxStudents`
- `preparatoryCode`

Course enrollment count is computed from saved study-plan rows.

### Course Incompatibility

Represents a pair of courses that cannot appear in the same study plan.

Fields:

- `courseCode`
- `incompatibleCode`

Store both directions for each incompatible pair to simplify checks:

- `02GOLOV -> 02LSEOV`
- `02LSEOV -> 02GOLOV`

### Study Plan

Represents the plan header for one user.

Fields:

- `userId`
- `planType`
- `updatedAt`

### Study Plan Course

Represents one selected course in a user's persisted study plan.

Fields:

- `userId`
- `courseCode`

## Recommended SQLite Schema

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL
);

CREATE TABLE courses (
  code TEXT PRIMARY KEY CHECK (length(code) = 7),
  name TEXT NOT NULL UNIQUE,
  credits INTEGER NOT NULL CHECK (credits > 0),
  max_students INTEGER CHECK (max_students IS NULL OR max_students > 0),
  preparatory_code TEXT,
  FOREIGN KEY (preparatory_code) REFERENCES courses(code)
);

CREATE TABLE course_incompatibilities (
  course_code TEXT NOT NULL,
  incompatible_code TEXT NOT NULL,
  PRIMARY KEY (course_code, incompatible_code),
  FOREIGN KEY (course_code) REFERENCES courses(code) ON DELETE CASCADE,
  FOREIGN KEY (incompatible_code) REFERENCES courses(code) ON DELETE CASCADE,
  CHECK (course_code <> incompatible_code)
);

CREATE TABLE study_plans (
  user_id INTEGER PRIMARY KEY,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('full-time', 'part-time')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE study_plan_courses (
  user_id INTEGER NOT NULL,
  course_code TEXT NOT NULL,
  PRIMARY KEY (user_id, course_code),
  FOREIGN KEY (user_id) REFERENCES study_plans(user_id) ON DELETE CASCADE,
  FOREIGN KEY (course_code) REFERENCES courses(code) ON DELETE CASCADE
);
```

## Why Use a Separate `study_plans` Table

The plan type belongs to the user's plan, not to the user identity. A separate table keeps the model explicit:

- User can exist without a plan.
- Plan can be deleted without deleting the user.
- Plan metadata can grow later without changing the user table.

This also makes oral-exam explanation easier because the ownership relationship is direct: one user has zero or one plan.

## Main Queries

### Course Catalog With Enrollment Counts

Return all courses sorted by name and include current saved enrollment counts:

```sql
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
```

Load incompatibilities separately and attach them as arrays in server code, or aggregate them with SQLite JSON functions if available. Separate loading is easier to explain and works reliably in course environments.

### Current User Plan

```sql
SELECT plan_type
FROM study_plans
WHERE user_id = ?;
```

```sql
SELECT c.*
FROM study_plan_courses spc
JOIN courses c ON c.code = spc.course_code
WHERE spc.user_id = ?
ORDER BY c.name COLLATE NOCASE ASC;
```

### Capacity Check For Save

When validating a draft for user `:userId`, count other users only:

```sql
SELECT COUNT(*) AS other_enrolled
FROM study_plan_courses
WHERE course_code = ?
  AND user_id <> ?;
```

The draft course can be saved when:

```text
max_students IS NULL OR other_enrolled < max_students
```

This preserves the current user's existing seat during edits.

## Seed Data Requirements

The database must include at least:

- Five users.
- At least one user with a part-time plan.
- At least one user with a full-time plan.
- At least two courses that have already reached max capacity.
- All required courses from the assignment.

## Required Course Seed

| Code | Name | Credits | Max students | Preparatory |
| --- | --- | ---: | ---: | --- |
| 02GOLOV | Architetture dei sistemi di elaborazione | 12 |  |  |
| 02LSEOV | Computer architectures | 12 |  |  |
| 01SQJOV | Data Science and Database Technology | 8 |  |  |
| 01SQMOV | Data Science e Tecnologie per le Basi di Dati | 8 |  |  |
| 01SQLOV | Database systems | 8 |  |  |
| 01OTWOV | Computer network technologies and services | 6 | 3 |  |
| 02KPNOV | Tecnologie e servizi di rete | 6 | 3 |  |
| 01TYMOV | Information systems security services | 12 |  |  |
| 01UDUOV | Sicurezza dei sistemi informativi | 12 |  |  |
| 05BIDOV | Ingegneria del software | 6 |  | 02GOLOV |
| 04GSPOV | Software engineering | 6 |  | 02LSEOV |
| 01UDFOV | Applicazioni Web I | 6 |  |  |
| 01TXYOV | Web Applications I | 6 | 3 |  |
| 01TXSOV | Web Applications II | 6 |  | 01TXYOV |
| 02GRSOV | Programmazione di sistema | 6 |  |  |
| 01NYHOV | System and device programming | 6 | 3 |  |
| 01SQOOV | Reti Locali e Data Center | 6 |  |  |
| 01TYDOV | Software networking | 7 |  |  |
| 03UEWOV | Challenge | 5 |  |  |
| 01URROV | Computational intelligence | 6 |  |  |
| 01OUZPD | Model based software design | 4 |  |  |
| 01URSPD | Internet Video Streaming | 6 | 2 |  |

## Required Incompatibility Seed

Store both directions for each relationship.

| Course | Incompatible with |
| --- | --- |
| 02GOLOV | 02LSEOV |
| 01SQJOV | 01SQMOV, 01SQLOV |
| 01SQMOV | 01SQJOV, 01SQLOV |
| 01SQLOV | 01SQJOV, 01SQMOV |
| 01OTWOV | 02KPNOV |
| 01TYMOV | 01UDUOV |
| 05BIDOV | 04GSPOV |
| 01UDFOV | 01TXYOV |
| 02GRSOV | 01NYHOV |

The reverse entries must also exist.

## Database Invariants

The application should preserve these invariants:

- A saved plan has a valid `plan_type`.
- A saved plan has a credit total inside its plan type range.
- A saved plan does not contain duplicate courses.
- A saved plan contains only existing course codes.
- A saved plan contains no incompatible pair.
- Every selected course with a preparatory course also contains that preparatory course.
- No capacity-limited course exceeds `max_students`.

Because SQLite constraints cannot express all of these business rules cleanly, the server's save operation must validate them inside one transaction.

## Transaction Strategy

Saving a plan should be transactional:

1. Start transaction.
2. Load requested courses and related constraints.
3. Validate course existence.
4. Validate credit range.
5. Validate incompatibilities.
6. Validate preparatory courses.
7. Validate capacity using counts excluding current user.
8. Upsert the `study_plans` row.
9. Delete previous `study_plan_courses` rows for the user.
10. Insert draft courses.
11. Commit.

On any error, rollback and return a clear API error.

Deleting a plan should also be transactional:

1. Start transaction.
2. Delete from `study_plans` by current user.
3. Let `ON DELETE CASCADE` delete selected courses.
4. Commit.

