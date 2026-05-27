# Testing and Exam Readiness

## Verification Strategy

The project is evaluated by navigating the application, so manual end-to-end behavior matters. Automated tests are still useful for validation helpers and API rules.

Recommended levels:

- Pure unit tests for validation helpers when practical.
- API smoke tests through manual HTTP calls or a small script.
- Manual browser tests for the full exam workflows.

## Manual Test Users

Seed at least five users. Include credentials in the root `README.md`.

Required plan coverage:

- At least one user with no study plan.
- At least one user with a part-time study plan.
- At least one user with a full-time study plan.

Recommended example set:

| Username | Purpose |
| --- | --- |
| `student1` | no plan, tests new plan creation |
| `student2` | part-time plan |
| `student3` | full-time plan |
| `student4` | fills capacity-limited course |
| `student5` | fills capacity-limited course |

Actual passwords must be listed in `README.md` and match the seeded hashes.

## Required Manual Test Cases

### Anonymous Catalog

1. Open `/`.
2. Verify all courses are visible.
3. Verify courses are sorted alphabetically by name.
4. Expand one course with incompatibilities.
5. Expand one course with a preparatory course.
6. Verify both rows can remain expanded at the same time.
7. Verify no add, remove, save, cancel, or delete actions are visible.

### Login

1. Open `/login`.
2. Submit wrong credentials.
3. Verify an error appears and app does not crash.
4. Submit valid credentials.
5. Verify redirect to `/`.
6. Verify user identity appears in the header.

### Create New Part-Time Plan

1. Login as a user with no plan.
2. Choose part-time.
3. Verify empty draft appears.
4. Verify credit range shows 20-40.
5. Try to save immediately.
6. Verify save is blocked or server rejects with credits too low.
7. Add valid courses until credits are in range.
8. Save.
9. Verify persisted plan appears after save.
10. Logout and login again.
11. Verify saved plan is still present.

### Create New Full-Time Plan

1. Login as a user with no plan or delete an existing plan first.
2. Choose full-time.
3. Verify credit range shows 60-80.
4. Add valid courses until credits are in range.
5. Save.
6. Verify persisted plan appears after save.

### Incompatibility Blocking

1. Start editing a plan.
2. Add `01UDFOV`.
3. Verify `01TXYOV` is marked unavailable.
4. Try to add `01TXYOV`.
5. Verify the UI explains that it is incompatible with `01UDFOV`.

Repeat with at least one more pair, such as:

- `02GOLOV` and `02LSEOV`
- `01OTWOV` and `02KPNOV`

### Preparatory Course Add Blocking

1. Start editing a plan.
2. Try to add `01TXSOV`.
3. Verify the UI explains that `01TXYOV` is required.
4. Add `01TXYOV`.
5. Verify `01TXSOV` can now be added, unless capacity blocks it.

### Preparatory Course Remove Blocking

1. Start from a plan containing `01TXYOV` and `01TXSOV`.
2. Try to remove `01TXYOV`.
3. Verify removal is blocked because `01TXSOV` depends on it.
4. Remove `01TXSOV`.
5. Verify `01TXYOV` can now be removed.

### Capacity Blocking

1. Use seed data where at least two courses have reached capacity.
2. Login as a user who does not already have one of those courses.
3. Start editing.
4. Verify the full course is marked unavailable.
5. Try to add it.
6. Verify a clear capacity message appears.

### Existing Seat Preservation

1. Login as a user whose persisted plan already includes a full course.
2. Edit the plan.
3. Keep the full course selected.
4. Save without removing it.
5. Verify save succeeds.

This proves the server excludes the current user's own enrollment during capacity validation.

### Cancel

1. Login as a user with an existing plan.
2. Start editing.
3. Add or remove courses.
4. Click cancel.
5. Verify the persisted plan is restored exactly.
6. Logout and login again.
7. Verify the plan did not change.

### Delete

1. Login as a user with a plan.
2. Delete the plan.
3. Verify the create controls appear.
4. Logout and login again.
5. Verify no plan exists.
6. Verify enrollment counts changed for deleted courses.

### Logout

1. Login.
2. Start editing a draft.
3. Logout.
4. Verify user-specific state disappears.
5. Verify catalog remains visible.

## API Smoke Checklist

Use browser dev tools, a REST client, or simple manual calls to verify:

- `GET /api/courses` works without login.
- `GET /api/study-plan` returns `401` without login.
- `POST /api/sessions` creates a session cookie.
- `GET /api/sessions/current` returns safe user data after login.
- `PUT /api/study-plan` rejects invalid plan type.
- `PUT /api/study-plan` rejects unknown course code.
- `PUT /api/study-plan` rejects incompatible courses.
- `PUT /api/study-plan` rejects missing preparatory courses.
- `PUT /api/study-plan` rejects a full course.
- `DELETE /api/study-plan` deletes only the current user's plan.

## README Checklist

The root `README.md` must include:

- Server API list with parameters and exchanged objects.
- Database table list with purpose.
- React route list.
- Main React component list.
- Screenshot of the logged-in home page during an editing session.
- Username and password for each seeded user.
- Any necessary setup note beyond `npm install`.

The screenshot must be committed to the repository and linked from the README.

## Submission Checklist

Before tagging final:

1. Remove `node_modules` from the repository if tracked.
2. Ensure dependencies are declared in `client/package.json` and `server/package.json`.
3. Confirm the server starts with:

```bash
cd server
nodemon index.mjs
```

4. Confirm the client starts with:

```bash
cd client
npm run dev
```

5. Test from a clean clone if possible.
6. Commit all required files.
7. Push to `main`.
8. Tag the final commit with lowercase `final`.
9. Push tags.

## Oral Exam Preparation

Be ready to explain:

- Why the app uses a two-server React plus Express architecture.
- How Passport session login works.
- Where the session cookie is created and sent back.
- Which endpoints are public and which are protected.
- How password hashing works.
- Why the client repeats validation even though the server is authoritative.
- How the server validates a save request.
- How capacity validation preserves the current user's own seat.
- How incompatibility is represented in the database.
- How preparatory-course removal is blocked.
- How React state separates persisted plan from draft plan.
- Why cancel does not need an API call.
- Why save uses a transaction.
- How foreign keys and join tables model the data.
- How enrollment counts are computed.
- How CORS is configured for credentialed requests.
- How errors are reported to the UI.

## Implementation Milestones

Recommended build order:

1. Create database schema and seed script.
2. Implement user authentication and session APIs.
3. Implement public course catalog API.
4. Implement study-plan read API.
5. Implement study-plan validation service.
6. Implement save and delete APIs with transactions.
7. Build React app shell, routing, and session state.
8. Build course catalog and expandable rows.
9. Build study-plan panel and draft editing state.
10. Wire add, remove, save, cancel, delete workflows.
11. Polish validation messages and loading states.
12. Complete README and screenshot.
13. Run final manual test checklist.

