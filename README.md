# Exam simulation: StudyPlan
## Student
- ID/name: fill with your official student data before submission.

## How to run
Server:

```bash
cd server
npm install
nodemon index.mjs
```

Client:

```bash
cd client
npm install
npm run dev
```

The React client runs on `http://localhost:5173` and calls the API server on `http://localhost:3001`.

## React Client Application Routes
- `/`: public course catalog; after login it also shows the study-plan workspace.
- `/login`: controlled login form for Passport session authentication.
- Any other path redirects to `/`.

## API Server
- `GET /api/courses`: public catalog, sorted by course name. Returns course code, name, credits, capacity, current enrollment, incompatibilities, and preparatory course.
- `POST /api/sessions`: login. Body `{ "username": "...", "password": "..." }`. Returns safe user data.
- `GET /api/sessions/current`: returns the authenticated user or `401`.
- `DELETE /api/sessions/current`: logs out and destroys the session.
- `GET /api/study-plan`: protected. Returns the current user's saved plan or `null`.
- `PUT /api/study-plan`: protected. Replaces the saved plan. Body `{ "planType": "full-time|part-time", "courseCodes": ["01TXYOV"] }`.
- `DELETE /api/study-plan`: protected. Deletes the current user's saved plan.

## Database Tables
- `users`: student credentials with salted password hashes.
- `courses`: official course catalog with credits, capacity, and one optional preparatory course.
- `course_incompatibilities`: symmetric incompatible course pairs.
- `study_plans`: one optional plan header per user, including the plan type.
- `study_plan_courses`: selected persisted courses for each saved plan.

The SQLite database is `server/studyplan.sqlite`. If it is missing, the server creates and seeds it at startup.

## Main React Components
- `App`: loads session/catalog data, owns authenticated user, persisted plan, and draft plan state.
- `HeaderNav`: shows app identity, login link, user identity, and logout action.
- `CourseCatalog`: expandable catalog table with add eligibility and constraint details.
- `StudyPlanPanel`: create/edit/save/cancel/delete workflow for the current student.
- `LoginPage`: controlled form that calls `POST /api/sessions`.

## Screenshot
![Logged-in editing session](./img/screenshot.svg)

## Users Credentials
All seeded users use password `password`.

| Username | Name | Initial state |
| --- | --- | --- |
| `student1` | Ada Lovelace | No study plan |
| `student2` | Grace Hopper | Part-time plan |
| `student3` | Alan Turing | Full-time plan |
| `student4` | Katherine Johnson | Part-time plan |
| `student5` | Edsger Dijkstra | Full-time plan |

At startup, `01TXYOV` and `01URSPD` are already at maximum capacity, which supports capacity-rule testing.

## Design Choices
- The backend uses Passport Local with HTTP-only session cookies because authentication must follow the WA1 course pattern.
- SQL is isolated in DAO modules; Express routes handle HTTP validation, status codes, and response shapes.
- Study-plan saving is transactional and revalidates credits, incompatibilities, preparatory constraints, duplicate codes, unknown courses, and capacity.
- The frontend keeps a clear separation between the saved `studyPlan` and local `draftPlan`; cancel only discards client state.
- `client/src/api.js` centralizes all fetch calls and always sends `credentials: 'include'`.

## Known Limitations
- The app is designed for desktop use, as allowed by the simulation text.
- Registration and plan-type changes are intentionally omitted. To change type, delete the plan and create a new one.
- Real-time updates are not implemented; capacity is rechecked by the server when saving.

## Use of AI Tools
AI assistance was used to implement and verify the project from the provided exam simulation and design documents. The output was checked with client build/lint and API smoke tests.
