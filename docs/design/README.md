# StudyPlan Application Design

This folder contains a human-readable design for the Web Applications I exam simulation described in:

- `docs/exam-simulation.md`
- `docs/exam_rules.md`

The design is written as an implementation guide and oral-exam study aid. It explains what the application should do, how the React client and Express server should be organized, which data must be stored, and where each rule is enforced.

## Document Map

1. [Requirements and Scope](01-requirements-and-scope.md)
   - Functional requirements, non-functional requirements, accepted assumptions, and out-of-scope behavior.
2. [Domain Model and Database](02-domain-model-and-database.md)
   - Entities, relationships, SQLite schema, seed data, and database invariants.
3. [HTTP API Design](03-api-design.md)
   - REST endpoints, request and response shapes, status codes, and authorization rules.
4. [Frontend Design](04-frontend-design.md)
   - React routes, component tree, client state, screens, and UI behavior.
5. [Validation and Workflows](05-validation-and-workflows.md)
   - Add, remove, save, cancel, delete, login, logout, and server-side validation flows.
6. [Security, Errors, and Quality](06-security-errors-quality.md)
   - Authentication, protected APIs, input validation, error handling, and coding standards.
7. [Testing and Exam Readiness](07-testing-and-exam-readiness.md)
   - Manual test cases, implementation checklist, README checklist, and oral discussion preparation.

## High-Level Product Summary

StudyPlan is a desktop-oriented single-page application that lets students view the university course catalog and, after login, create and maintain one personal study plan.

Anonymous users can browse all offered courses. Authenticated users can choose a full-time or part-time study-plan type, add valid courses, remove valid courses, save the plan persistently, cancel unsaved edits, or delete the plan entirely.

The application must enforce three course-level constraints:

- Incompatible courses cannot be selected together.
- A course with a preparatory course can be selected only if the preparatory course is already in the plan.
- A course with a maximum number of students cannot be selected after its capacity is reached.

The application must also enforce credit limits on save:

| Plan type | Minimum credits | Maximum credits |
| --- | ---: | ---: |
| Full-time | 60 | 80 |
| Part-time | 20 | 40 |

## Architecture Decision

Use the required two-server SPA architecture:

- `client`: React running through Vite in development mode with `StrictMode`.
- `server`: Node.js with Express, Passport.js, session cookies, and SQLite.
- Browser and API communicate through HTTP JSON APIs with CORS configured for credentialed requests.

The server is the source of truth for authentication, persisted study plans, course capacity, and all validation. The client repeats validation only to give immediate feedback and prevent obvious invalid operations.

## Primary Design Goals

- Keep the implementation explainable during the oral exam.
- Keep all business rules centralized enough that they can be tested and discussed clearly.
- Avoid exposing unnecessary data to the client, especially password hashes and salts.
- Avoid direct DOM manipulation in React.
- Make invalid operations visible and understandable to the user.
- Keep the database schema normalized but simple.

