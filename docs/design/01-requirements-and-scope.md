# Requirements and Scope

## Required User Types

### Anonymous User

An anonymous user can:

- Open the home page.
- See the full university course catalog.
- Sort order is fixed: alphabetical by course name.
- Expand or collapse each course independently.
- See course constraints when a row is expanded.
- Go to the login page.

An anonymous user cannot:

- Create a study plan.
- Add or remove courses.
- Save, cancel, or delete a study plan.
- Access protected study-plan APIs.

### Authenticated Student

An authenticated student can:

- See the same full course catalog as anonymous users.
- See the current study plan if one exists.
- Create an empty study plan if none exists.
- Choose exactly one plan type when creating a plan: full-time or part-time.
- Edit the displayed study plan.
- Add only courses that satisfy all constraints.
- Remove only courses whose removal does not break preparatory-course dependencies.
- Save the edited plan.
- Cancel unsaved edits.
- Delete the entire persisted study plan.
- Logout.

Each authenticated student owns exactly zero or one study plan.

## Functional Requirements

### Course Catalog

Each course has:

- `code`: unique 7-character identifier.
- `name`: course name.
- `credits`: integer number of credits.
- `maxStudents`: nullable integer capacity.
- `enrolledStudents`: computed number of students who currently saved the course in their persisted study plan.
- `incompatibleCodes`: zero or more incompatible course codes.
- `preparatoryCode`: nullable code of the required preparatory course.

The catalog page must show:

- Course code.
- Course name.
- Credits.
- Current enrolled-student count.
- Maximum student count when present.
- Expandable constraint details.

Multiple course rows may be expanded at the same time.

### Study Plan Types

The selected plan type determines the credit range:

| Plan type | Internal value | Credits |
| --- | --- | --- |
| Full-time | `full-time` | 60 to 80 |
| Part-time | `part-time` | 20 to 40 |

The plan type is chosen when creating a plan. Changing plan type after creation is not a required feature. To change the type, the student can delete the plan and create a new one.

### Editing Session

The application separates the persisted plan from the currently edited plan.

- Persisted plan: last saved version in SQLite.
- Draft plan: local client copy used during editing.

Save replaces the persisted plan with the draft plan after server validation.

Cancel discards the draft and restores the last persisted plan. If the plan was newly created and never saved, cancel returns to the state where no plan exists.

Delete removes the persisted plan and exits editing.

### Constraint Rules

#### Incompatibility

If course A is incompatible with course B, the two courses cannot be selected together.

The rule should be treated as symmetric even if the database stores only one direction. For simple querying, store both directions in the `course_incompatibilities` table.

#### Preparatory Course

If course A has preparatory course B:

- A can be added only when B is already in the draft plan.
- B cannot be removed while A is still in the draft plan.

The exam text says each course can have one mandatory preparatory course.

#### Maximum Students

If `maxStudents` is null, the course has no capacity limit.

If `maxStudents` is an integer, a student can add the course only when the number of persisted enrolled students is below the limit.

Important editing detail:

- If the student already has the course in their persisted plan, the student keeps their reserved seat while editing.
- The server validation should exclude the current student's existing enrollment when checking whether the draft can be saved.

### Credit Validation

During editing, the UI always shows:

- Current draft credits.
- Minimum allowed credits.
- Maximum allowed credits.

The client may prevent additions that exceed the maximum credits. The server must validate the final credit total on save.

Saving is valid only when total credits are inside the inclusive range for the selected plan type.

## Non-Functional Requirements

### Required Stack

- JavaScript.
- React SPA.
- Node.js.
- Express.
- Passport.js with local strategy.
- Session cookies.
- SQLite database file.
- Two-server pattern.
- CORS configured for credentialed requests.

### Required Project Shape

The repository root must contain:

- `README.md`
- `client/`
- `server/`

Required start commands:

```bash
cd server
nodemon index.mjs
```

```bash
cd client
npm run dev
```

### Browser Scope

The application is designed for desktop browsers. Mobile responsiveness is not required by the exam.

The application should not reload itself during normal user operations.

Manual URL entry and browser refresh behavior outside `/` are not evaluated.

## Design Assumptions

- The home page route is `/`.
- Login uses a separate `/login` route.
- After successful login, the user returns to `/`.
- The server returns only safe user fields: `id`, `username`, and optionally `name`.
- The client does not receive password hash, password salt, or other sensitive fields.
- Course enrollment counts are derived from persisted plans, not from unsaved client drafts.
- The server rejects duplicate course codes in save requests.
- Course codes are canonical uppercase strings.

## Out of Scope

The following features are not required:

- User registration.
- Password reset.
- Admin course management.
- Multiple study plans per student.
- Changing the study-plan type without deleting the plan.
- Mobile-specific layout.
- Server-side rendering.
- Real-time multi-user updates.

