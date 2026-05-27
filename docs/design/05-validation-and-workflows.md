# Validation and Workflows

## Validation Ownership

Validation is intentionally duplicated:

- Client validation improves usability and prevents obvious invalid operations.
- Server validation is authoritative and protects persisted data.

Never rely only on the client. A user can bypass the browser UI and call APIs directly.

## Credit Ranges

```js
const PLAN_LIMITS = {
  'full-time': { min: 60, max: 80 },
  'part-time': { min: 20, max: 40 }
};
```

The server should use the same values in its own module.

## Add Course Workflow

### Client Flow

1. User clicks `Add` on a course row.
2. Client checks add eligibility.
3. If invalid, show the reason and do not modify the draft.
4. If valid, append the course to `draftPlan.courses`.
5. Recompute total credits and all course eligibility states.

### Add Failure Reasons

Recommended reason priority:

1. Already selected.
2. Adding would exceed max credits.
3. Missing preparatory course.
4. Incompatible with selected course.
5. Course is full.

Reason priority avoids confusing stacked messages. The expanded course details can still show all constraints.

## Remove Course Workflow

### Client Flow

1. User clicks `Remove` in the selected-course list.
2. Client checks whether any selected course has this course as its preparatory course.
3. If removal would break a dependency, show a reason and keep the draft unchanged.
4. If valid, remove the course from `draftPlan.courses`.
5. Recompute total credits and eligibility states.

### Remove Failure Example

```text
Cannot remove 01TXYOV because Web Applications II requires it.
```

## Save Plan Workflow

### Client Flow

1. User clicks `Save`.
2. Client validates draft shape and credit range.
3. If invalid, show local error and do not call the API.
4. Call `PUT /api/study-plan`.
5. If successful, replace `studyPlan` with the returned plan.
6. Clear `draftPlan`.
7. Refresh the catalog or update enrollment counts from the returned data.
8. Stay on the logged-in home page.

### Server Flow

1. Require authentication.
2. Parse JSON body.
3. Validate `planType`.
4. Validate `courseCodes` is an array of unique 7-character strings.
5. Load all referenced courses.
6. Reject unknown course codes.
7. Compute total credits.
8. Validate credit range.
9. Validate incompatibilities.
10. Validate preparatory courses.
11. Validate capacity for each selected course.
12. Save in one transaction.
13. Return the saved plan.

## Server Validation Details

### Duplicate Courses

Reject requests where `courseCodes.length !== new Set(courseCodes).size`.

Error:

```json
{
  "error": "DUPLICATE_COURSE",
  "message": "The study plan contains duplicate course codes."
}
```

### Unknown Courses

If the client submits a code not found in `courses`, reject the save.

Error:

```json
{
  "error": "COURSE_NOT_FOUND",
  "message": "Course 99XXXXX does not exist.",
  "details": { "courseCode": "99XXXXX" }
}
```

### Credit Range

If below minimum:

```json
{
  "error": "CREDITS_TOO_LOW",
  "message": "A part-time plan requires at least 20 credits.",
  "details": { "totalCredits": 18, "minCredits": 20 }
}
```

If above maximum:

```json
{
  "error": "CREDITS_TOO_HIGH",
  "message": "A part-time plan cannot exceed 40 credits.",
  "details": { "totalCredits": 42, "maxCredits": 40 }
}
```

### Incompatibility

For each selected course, check whether any incompatible code is also selected.

Error:

```json
{
  "error": "COURSE_INCOMPATIBLE",
  "message": "01UDFOV cannot be selected with 01TXYOV.",
  "details": {
    "courseCode": "01UDFOV",
    "conflictingCode": "01TXYOV"
  }
}
```

### Preparatory Course

For each selected course with `preparatory_code`, check whether that code is selected too.

Error:

```json
{
  "error": "PREPARATORY_MISSING",
  "message": "01TXSOV requires preparatory course 01TXYOV.",
  "details": {
    "courseCode": "01TXSOV",
    "preparatoryCode": "01TXYOV"
  }
}
```

### Capacity

For each selected course with `max_students`, count persisted rows from other users.

The course is valid for the current user's draft when:

```text
otherSavedEnrollments < max_students
```

Error:

```json
{
  "error": "COURSE_FULL",
  "message": "01TXYOV has reached its maximum number of students.",
  "details": {
    "courseCode": "01TXYOV",
    "maxStudents": 3
  }
}
```

## Cancel Workflow

### Existing Persisted Plan

1. User clicks `Cancel`.
2. Client discards `draftPlan`.
3. UI shows `studyPlan` unchanged.
4. No API call is required.

### New Unsaved Plan

1. User clicks `Cancel`.
2. Client discards `draftPlan`.
3. UI returns to "no study plan" state.
4. No API call is required.

## Delete Workflow

1. User clicks `Delete`.
2. Optional confirmation dialog asks for confirmation.
3. Client calls `DELETE /api/study-plan`.
4. Server deletes the plan transactionally.
5. Client sets `studyPlan = null` and `draftPlan = null`.
6. Client refreshes course catalog to update enrollment counts.
7. UI returns to logged-in home page with create controls.

The confirmation dialog is useful because delete is destructive, but it is not an exam requirement.

## Login Workflow

1. User opens `/login`.
2. User submits username and password.
3. Client calls `POST /api/sessions`.
4. Server authenticates with Passport local strategy.
5. On success, server creates a session cookie.
6. Client stores safe user in state.
7. Client fetches `GET /api/study-plan`.
8. Client navigates to `/`.

## Logout Workflow

1. User clicks `Logout`.
2. Client calls `DELETE /api/sessions/current`.
3. Server destroys the session.
4. Client clears authenticated state.
5. Client navigates to `/`.

## Course Expansion Workflow

1. User clicks expand control in a course row.
2. Client toggles that course code in `expandedCodes`.
3. Expanded rows remain independent.
4. Expanding one row does not collapse any other row.

Use a `Set` in state:

```js
setExpandedCodes(current => {
  const next = new Set(current);
  if (next.has(code)) next.delete(code);
  else next.add(code);
  return next;
});
```

## Concurrency Considerations

The exam does not require real-time updates, but capacity checks can become stale if two users edit at the same time.

Design response:

- Client uses current catalog counts as hints.
- Server revalidates capacity on save.
- If a course becomes full before save, the save fails with `COURSE_FULL`.
- Client shows the server error and refreshes the course catalog.

This is enough for correctness.

