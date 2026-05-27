# Security, Errors, and Quality

## Authentication

Use Passport.js local strategy with session cookies.

Password storage:

- Store a random salt per user.
- Store a derived password hash.
- Do not store plaintext passwords.
- Do not return hash or salt in API responses.

Recommended hashing approach:

- `crypto.scrypt` or `crypto.pbkdf2` from Node's standard library.
- Store hash and salt as hex strings.

## Session Configuration

Use `express-session` with:

- Secret loaded from configuration or a constant suitable for the exam project.
- `resave: false`.
- `saveUninitialized: false`.
- Cookie configured for same-site local development.

Example policy:

```js
app.use(session({
  secret: 'replace-this-in-real-deployments',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax'
  }
}));
```

For the two-server local development pattern, configure CORS with credentials:

```js
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
```

## Protected Route Middleware

Use one middleware for protected APIs:

```js
function requireAuth(req, res, next) {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      error: 'AUTH_REQUIRED',
      message: 'Authentication is required.'
    });
  }
  return next();
}
```

Apply it to:

- `GET /api/study-plan`
- `PUT /api/study-plan`
- `DELETE /api/study-plan`

Do not apply it to `GET /api/courses`.

## Data Exposure Rules

The client should receive:

- Course information required by the UI.
- Safe user identity.
- Current user's study plan.
- Validation messages relevant to the current operation.

The client should not receive:

- Password hashes.
- Password salts.
- Other users' personal data.
- Raw SQL errors.
- Stack traces.

## Input Validation

Validate at the HTTP boundary before touching the database.

### Login Body

Rules:

- `username` is a non-empty string.
- `password` is a non-empty string.

### Save Study Plan Body

Rules:

- `planType` is either `full-time` or `part-time`.
- `courseCodes` is an array.
- Each code is a 7-character string.
- No duplicates.
- The array can be empty during draft creation on the client, but saving an empty plan will fail credit validation.

## Error Handling

Use consistent application errors and a final Express error middleware.

Recommended error shape:

```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable explanation.",
  "details": {}
}
```

### Error Categories

| HTTP status | Use for |
| ---: | --- |
| 400 | malformed request or invalid value type |
| 401 | unauthenticated request to protected endpoint |
| 403 | authenticated but forbidden, unlikely needed here |
| 404 | referenced course not found |
| 409 | business-rule conflict |
| 500 | unexpected server error |

## React Error and Loading States

Every API call should have:

- Loading state for the affected area.
- Recoverable error display.
- No uncaught promise rejection.

Examples:

- Login failure: show message near login form.
- Save failure: show message in study-plan panel.
- Course load failure: show page-level alert with retry.
- Logout failure: show alert and keep current state until resolved.

## React Quality Rules

Follow React patterns expected by the course:

- Use functional components.
- Use hooks for state and effects.
- Do not manipulate the DOM directly.
- Do not use jQuery.
- Keep effects dependency arrays correct.
- Avoid storing derived state unless it prevents excessive recomputation.
- Keep validation helpers pure.
- Use stable keys, especially course codes.

## Server Quality Rules

- Keep route handlers small.
- Put database access in DAO functions.
- Put study-plan validation in a service module.
- Use prepared SQL statements with parameters.
- Use transactions for save and delete.
- Return precise errors instead of generic failures.
- Avoid global mutable state for user plans or course enrollment.

## Database Quality Rules

- Use foreign keys.
- Enable `PRAGMA foreign_keys = ON`.
- Use primary keys for join tables.
- Store capacities as nullable integers.
- Store course credits as integers.
- Keep seed data deterministic.

## Usability Rules

The UI should make the following visible:

- Whether the user is logged in.
- Whether a study plan exists.
- Whether the user is editing a draft.
- Current credits and allowed range.
- Why a course cannot be added.
- Why a course cannot be removed.
- Whether save succeeded or failed.

Avoid making users discover errors only after pressing save when the client can already know the issue.

## Console and Runtime Cleanliness

Before submission:

- Browser console should have no application errors.
- Server terminal should have no unhandled exceptions.
- React Strict Mode should not cause duplicate unwanted mutations.
- API calls should not be triggered in infinite loops.
- Lint warnings should be reviewed and fixed where practical.

## Originality and Oral-Exam Considerations

The exam rules warn that overly similar submissions can fail similarity checks. This design intentionally describes decisions and tradeoffs rather than prescribing exact code.

When implementing, the student should:

- Use names and component boundaries they understand.
- Avoid copying unexplained code.
- Be able to explain every helper, route, query, and validation branch.
- Keep the solution simple enough to discuss under oral-exam pressure.

