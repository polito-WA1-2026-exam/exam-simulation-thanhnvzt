# Frontend Design

## UI Concept

The application has one primary workspace: the home page.

The home page is split into two functional areas:

- Course catalog: always visible.
- Study plan panel: visible only after login.

This supports the assignment requirement that logged-in users continue to see the full course list while creating or editing a plan.

## Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | public | Home page with catalog and optional study plan area |
| `/login` | anonymous preferred | Login form |
| fallback | public | Redirect to `/` or show a simple not-found page |

The exam does not evaluate manual URL entry except `/`, so route handling can stay simple.

## App-Level State

The root component owns:

- `user`: authenticated user or `null`.
- `courses`: course catalog.
- `studyPlan`: persisted plan from the server or `null`.
- `draftPlan`: local editing copy or `null`.
- `isLoading`: app-level loading state.
- `error`: recoverable error shown in the UI.

Derived state:

- `isAuthenticated = user !== null`
- `isEditing = draftPlan !== null`
- `activePlan = draftPlan ?? studyPlan`
- `selectedCodes = new Set(activePlan?.courses.map(course => course.code))`
- `totalCredits = sum(activePlan.courses[].credits)`

## Component Tree

```text
App
  AppLayout
    HeaderNav
    AlertArea
    HomePage
      CourseCatalog
        CourseTable
          CourseRow
            CourseConstraintDetails
      StudyPlanPanel
        PlanCreateControls
        PlanSummary
        SelectedCourseList
        PlanActionBar
  LoginPage
```

## Component Responsibilities

### `App`

Responsibilities:

- On mount, check current session.
- Load course catalog.
- Load study plan when a user is authenticated.
- Hold global state and pass callbacks to pages.

### `HeaderNav`

Responsibilities:

- Show app name.
- Show logged-in student name or username.
- Show login link for anonymous users.
- Show logout button for authenticated users.

Logout behavior:

1. Call `DELETE /api/sessions/current`.
2. Clear `user`, `studyPlan`, and `draftPlan`.
3. Reload public course catalog if necessary.
4. Navigate to `/`.

### `CourseCatalog`

Responsibilities:

- Show all courses sorted by name.
- Keep expanded row state as a `Set` of course codes.
- Render add eligibility for each course during editing.
- Show a clear reason when a course cannot be added.

Props:

- `courses`
- `selectedCodes`
- `draftPlan`
- `isEditing`
- `eligibilityByCode`
- `onAddCourse`

### `CourseRow`

Responsibilities:

- Show course summary.
- Toggle expanded details.
- Show add button during editing when the course is addable.
- Show disabled state and reason when the course is not addable.
- Mark already selected courses.

Recommended columns:

| Column | Content |
| --- | --- |
| Expand | button or disclosure icon |
| Code | course code |
| Name | course name |
| Credits | integer |
| Students | `enrolled / max` or just `enrolled` |
| Status | selected, full, missing prep, incompatible, available |
| Action | add button during editing |

### `CourseConstraintDetails`

Responsibilities:

- Show incompatible course codes and names when available.
- Show preparatory course code and name when available.
- Show "No constraints" when none exist.

### `StudyPlanPanel`

Responsibilities:

- For authenticated user with no plan and no draft: show create controls.
- For authenticated user with persisted plan and no draft: show read-only plan plus edit/delete actions.
- For authenticated user with draft: show editing controls.

### `PlanCreateControls`

Responsibilities:

- Let the student choose full-time or part-time.
- Create a draft plan with no courses.

Creating a draft does not call the server yet. Persistence happens on save.

### `PlanSummary`

Responsibilities:

- Show plan type.
- Show total credits.
- Show allowed credit range.
- Highlight under-minimum or over-maximum conditions.

Example:

```text
Full-time plan: 54 / 60-80 credits
```

### `SelectedCourseList`

Responsibilities:

- Show draft or persisted selected courses.
- During editing, show remove actions.
- Disable removal and show a reason when removing would break a preparatory dependency.

### `PlanActionBar`

Responsibilities:

- During read-only persisted view: show `Edit` and `Delete`.
- During draft editing: show `Save`, `Cancel`, and `Delete`.
- Disable `Save` when client-side validation fails.
- Show server validation errors after failed save.

## UI States

### Anonymous Home

Visible:

- Header with login link.
- Full course catalog.
- Expandable course rows.

Hidden:

- Study-plan create, add, remove, save, cancel, delete actions.

### Logged-In With No Plan

Visible:

- Header with user identity and logout.
- Full course catalog.
- Study-plan panel with plan type selector.

Course rows have no add buttons until the user creates a draft plan.

### Editing New Empty Plan

Visible:

- Full course catalog with add buttons and unavailable reasons.
- Empty selected-course list.
- Credit summary.
- Save disabled because credits are below minimum.
- Cancel available.
- Delete can be hidden or treated like cancel because no persisted plan exists.

### Logged-In With Existing Plan

Visible:

- Full course catalog.
- Study-plan panel showing persisted selected courses.
- Total credits and allowed range.
- Edit button.
- Delete button.

The catalog can mark selected courses but should not allow adding until edit mode starts.

### Editing Existing Plan

Visible:

- Draft selected courses.
- Add and remove controls.
- Save, cancel, and delete controls.
- Immediate feedback for invalid add or remove operations.

Cancel restores the persisted plan from `studyPlan`.

## Client-Side Validation Helpers

Recommended helpers:

```text
getCreditRange(planType)
getTotalCredits(courses)
getCourseByCode(courses, code)
getAddEligibility(course, draftPlan, allCourses)
getRemoveEligibility(courseCode, draftPlan, allCourses)
validateDraftPlan(draftPlan, allCourses)
```

Keep helpers pure. This makes behavior easy to test and explain.

## Client-Side Add Eligibility

A course is addable when:

- A draft plan exists.
- The course is not already selected.
- Adding it would not exceed the max credit value.
- No selected course is incompatible with it.
- Its preparatory course is absent or already selected.
- Capacity is not full, except when the course was already in the persisted plan and remains reserved for the same user.

The client may not know all concurrency conditions, so the server still repeats this validation on save.

## Client-Side Remove Eligibility

A course is removable when no other selected course depends on it as a preparatory course.

Example:

- Draft contains `01TXYOV` and `01TXSOV`.
- `01TXSOV` requires `01TXYOV`.
- Removing `01TXYOV` is blocked until `01TXSOV` is removed.

## Styling Guidance

The exam values usability and clarity more than visual novelty. A practical desktop layout is enough:

- Use a clean table for the catalog.
- Use a side panel or lower panel for the study plan.
- Use badges for status labels such as `selected`, `full`, `missing preparatory`, and `incompatible`.
- Use visible feedback near the action that failed.
- Avoid hidden rules that only appear after clicking save.

React Bootstrap is acceptable if declared in `package.json`, but custom CSS is also fine.

