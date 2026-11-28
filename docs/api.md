# API

Base path: `/api/v1`. Breaking changes get a new version (`/api/v2`), never a
mutation of an existing one.

## Error envelope

Every error response is a single JSON shape (see
`apps/api/src/middleware/error.ts`):

```json
{
  "code": "validation_error",
  "message": "Request body failed validation.",
  "requestId": "6f1c…"
}
```

- `code` — stable, machine-readable string (`not_found`, `validation_error`, …).
- `message` — human-readable; safe to show to developers, not necessarily users.
- `requestId` — correlation id, also returned on the `x-request-id` header, for
  matching a client error to server logs.

Throw an `AppError(status, code, message)` to produce a specific error; anything
else becomes a generic `500 internal_error`.

## Adding a route

1. Create `apps/api/src/routes/v1/<feature>.ts` exporting a `Router`.
2. Validate the body with `validateBody(schema)`, using a schema from
   `@pcic/shared` so the web form and the endpoint share one definition.
3. Protect private or mutating routes with the `requireMember` middleware.
4. Mount it in `apps/api/src/routes/v1/index.ts`:
   `v1Router.use("/<feature>", featureRouter)`.

## Sign-up (M1-2)

### POST /api/v1/auth/signup

Public endpoint, rate limited to 20 requests per hour per IP.

Body (JSON):

| Field               | Required | Rules                                             |
| ------------------- | -------- | ------------------------------------------------- |
| `fullName`          | yes      | at least 2 characters                             |
| `email`             | yes      | must end in `@hu.edu.et` or a subdomain of it     |
| `studentId`         | yes      | at least 3 characters                             |
| `password`          | yes      | at least 8 characters, with a letter and a number |
| `requestedDomainId` | no       | UUID of a domain (the form does not send it yet)  |
| `motivation`        | no       | up to 1000 characters                             |

Success: `201` with `{ status: "pending_verification", message }`.

Errors use the standard shape `{ code, message, requestId }`:

| Code                       | Status  | Meaning                                   |
| -------------------------- | ------- | ----------------------------------------- |
| `validation_error`         | 422     | A field failed validation                 |
| `email_domain_not_allowed` | 422     | Email is outside the university domain    |
| `weak_password`            | 422     | Supabase rejected the password            |
| `email_taken`              | 409     | An account with this email already exists |
| `already_registered`       | 409     | Student ID or email already registered    |
| `signup_failed`            | 500/502 | Account or application could not be saved |

### What sign-up creates

1. A Supabase Auth user (sends the verification email).
2. A `members` row (`status = pending`).
3. An `applications` row (`status = pending`).

If saving fails, the API deletes the auth user and any partial rows.
