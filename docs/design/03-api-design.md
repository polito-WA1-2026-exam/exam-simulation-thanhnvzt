# HTTP API Design

## API Principles

- JSON in both directions.
- Session-cookie authentication with Passport.js.
- `credentials: 'include'` on client fetch calls.
- Server validates every protected mutation.
- Client receives only data needed for rendering and decisions.
- Error responses use a consistent shape.

## Common Response Shapes

### Error

```json
{
  "error": "COURSE_INCOMPATIBLE",
  "message": "Course 01UDFOV cannot be selected with 01TXYOV.",
  "details": {
    "courseCode": "01UDFOV",
    "conflictingCode": "01TXYOV"
  }
}
```

### Safe User

```json
{
  "id": 1,
  "username": "s123456",
  "name": "Ada Lovelace"
}
```

Do not return password hashes, salts, or internal Passport fields.

### Course

```json
{
  "code": "01TXYOV",
  "name": "Web Applications I",
  "credits": 6,
  "maxStudents": 3,
  "enrolledStudents": 3,
  "preparatoryCode": null,
  "incompatibleCodes": ["01UDFOV"]
}
```

### Study Plan

```json
{
  "planType": "full-time",
  "minCredits": 60,
  "maxCredits": 80,
  "totalCredits": 66,
  "courses": [
    {
      "code": "01TXYOV",
      "name": "Web Applications I",
      "credits": 6,
      "maxStudents": 3,
      "enrolledStudents": 3,
      "preparatoryCode": null,
      "incompatibleCodes": ["01UDFOV"]
    }
  ]
}
```

## Authentication Endpoints

### `POST /api/sessions`

Logs in a user.

Request:

```json
{
  "username": "s123456",
  "password": "password"
}
```

Success:

- Status: `201 Created`
- Body: safe user object.

Errors:

- `400 Bad Request` for malformed body.
- `401 Unauthorized` for wrong credentials.

### `GET /api/sessions/current`

Returns the currently authenticated user.

Success:

- Status: `200 OK`
- Body: safe user object.

Errors:

- `401 Unauthorized` if no active session exists.

### `DELETE /api/sessions/current`

Logs out the current user.

Success:

- Status: `204 No Content`

This endpoint should be idempotent enough for UI use, but returning `401` when no session exists is also acceptable if the client handles it.

## Course Endpoints

### `GET /api/courses`

Public endpoint. Returns all courses in alphabetical order by course name.

Success:

- Status: `200 OK`
- Body:

```json
[
  {
    "code": "01UDFOV",
    "name": "Applicazioni Web I",
    "credits": 6,
    "maxStudents": null,
    "enrolledStudents": 1,
    "preparatoryCode": null,
    "incompatibleCodes": ["01TXYOV"]
  }
]
```

Notes:

- The endpoint is public because anonymous users need it.
- It should not include user-specific information.
- It should not expose internal table names.

## Study Plan Endpoints

All study-plan endpoints require authentication.

### `GET /api/study-plan`

Returns the current user's persisted study plan.

Success when plan exists:

- Status: `200 OK`
- Body: study plan object.

Success when no plan exists:

- Status: `200 OK`
- Body:

```json
null
```

Errors:

- `401 Unauthorized` when no session exists.

### `PUT /api/study-plan`

Creates or replaces the current user's persisted study plan.

Request:

```json
{
  "planType": "part-time",
  "courseCodes": ["01TXYOV", "01TXSOV", "01URROV", "01OUZPD"]
}
```

Success:

- Status: `200 OK`
- Body: saved study plan object.

Validation errors:

- `400 Bad Request`: malformed body, invalid plan type, duplicate codes, invalid code format.
- `404 Not Found`: one or more course codes do not exist.
- `409 Conflict`: valid shape but violates business constraints.

Possible conflict error codes:

- `CREDITS_TOO_LOW`
- `CREDITS_TOO_HIGH`
- `COURSE_INCOMPATIBLE`
- `PREPARATORY_MISSING`
- `COURSE_FULL`

Why use `PUT`:

- The operation replaces the user's full plan with the request body.
- Repeating the same request should result in the same persisted plan.

If the implementation already uses `POST`, that can still satisfy the exam, but the semantics should be explained in the README.

### `DELETE /api/study-plan`

Deletes the current user's persisted study plan.

Success:

- Status: `204 No Content`

Errors:

- `401 Unauthorized` when no session exists.

Deleting a non-existing plan may return `204 No Content` because the target final state is achieved.

## API Authorization Matrix

| Endpoint | Anonymous | Authenticated |
| --- | --- | --- |
| `GET /api/courses` | allowed | allowed |
| `POST /api/sessions` | allowed | allowed, but client should avoid duplicate login |
| `GET /api/sessions/current` | 401 | allowed |
| `DELETE /api/sessions/current` | 401 or 204 | allowed |
| `GET /api/study-plan` | 401 | allowed |
| `PUT /api/study-plan` | 401 | allowed |
| `DELETE /api/study-plan` | 401 | allowed |

## Server Module Organization

Recommended `server/` structure:

```text
server/
  index.mjs
  db/
    db.mjs
    init.mjs
    seed.mjs
  dao/
    users-dao.mjs
    courses-dao.mjs
    study-plans-dao.mjs
  services/
    study-plan-validator.mjs
  routes/
    sessions-routes.mjs
    courses-routes.mjs
    study-plan-routes.mjs
  middleware/
    auth.mjs
    errors.mjs
```

For a small exam project, this can be simplified. The key point is that route handlers should not contain all SQL, validation, and response formatting in one large block.

## Example Fetch Wrapper

The client should centralize fetch behavior:

```js
async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new ApiError(response.status, errorBody);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
```

This keeps error handling consistent across the app.

