# API Design

Agreed 2026-12-10, before the backend was built.

## Conventions

- Every route starts with `/api/v1`.
- Subjects and sets are identified by slug, made from the name by a middleware that calls `slugify()`. Renaming one changes its slug, so its old path returns 404. Duplicate names still need a unique slug, and `new` and `edit` are reserved.
- Logging in sets a JWT in an `httpOnly`, `sameSite`, `secure` cookie. The JWT holds only the user id.
- `protect` verifies the cookie, looks up the user in the database and sets `req.user` (`id` and `role`), or responds `401`. `restrictTo("student")` or `restrictTo("admin")` goes after it and responds `403` to other roles. `identifyUser` does the same as `protect` but lets guests through, for the two `/cards` routes. The frontend never sends a user id.
- CORS allows the frontend's origin, with credentials. CORS doesn't override `sameSite`: in production, the frontend and API must share a site (`app.example.com` and `api.example.com`).
- A test is saved once, when it ends.
- Dates in responses are ISO text (`2026-12-10T22:00:00.000Z`).
- Requests that must confirm a password send it in the body, including `DELETE`.

## Routes

All paths below are under `/api/v1`.

### Health

```
GET    /health
```

### Auth and account

```
POST   /users                    sign up (students only)
POST   /login
POST   /logout
GET    /me
PATCH  /me                       name and email
DELETE /me                       password in body
GET    /me/dashboard             students only
PATCH  /me/password
POST   /password-reset           request a reset link
PATCH  /password-reset/:token    set a new password
```

- `POST /password-reset` responds the same way whether or not the email is registered.
- Reset tokens are single-use and short-lived, and are kept out of the logs.

### Content (public, published only)

```
GET    /subjects                                       with their sets
GET    /subjects/:subjectSlug                          with its sets
GET    /subjects/:subjectSlug/sets/:setSlug
GET    /subjects/:subjectSlug/sets/:setSlug/cards          to browse: first 3 for guests, all if logged in
GET    /subjects/:subjectSlug/sets/:setSlug/cards/study    for a study session: all, with starting grades for students
```

### Student activity

Under `/subjects/:subjectSlug/sets/:setSlug`, for the logged-in student:

```
POST   /study-sessions
POST   /test-sessions
GET    /test-sessions?page=
GET    /test-sessions/:testSessionId
GET    /track-record
```

Known risk: if a set is renamed while a student is testing on it, saving to the old slug returns 404 and the result is lost.

### Admin content

Each has `GET` (list) and `POST`, then `GET`, `PATCH` and `DELETE` for one item.

| List and create                                    | One item        |
| -------------------------------------------------- | --------------- |
| `/admin/subjects`                                  | `/:subjectSlug` |
| `/admin/subjects/:subjectSlug/sets`                | `/:setSlug`     |
| `/admin/subjects/:subjectSlug/sets/:setSlug/cards` | `/:cardId`      |

Lists take `?page=`. Subjects and sets also take `query`, `sort` and `direction`.

### Admin users and dashboard

```
GET    /admin/users?role=&query=&sort=&direction=&page=
POST   /admin/users                         create an admin
GET    /admin/users/:userId
PATCH  /admin/users/:userId                 students only
DELETE /admin/users/:userId                 students only; admin's password in body
PATCH  /admin/users/:userId/password        students only
GET    /admin/users/:userId/test-sessions?page=
GET    /admin/dashboard
```

## Responses

JSend style.

```jsonc
// A list. `results` is the length of the array; `pagination` is only on paged lists.
{
  "status": "success",
  "results": 10,
  "pagination": { "page": 1, "pageCount": 3, "pageSize": 10, "total": 24 },
  "data": { "data": [] }
}

// One item
{ "status": "success", "data": { "data": {} } }

// An error. `status` is "fail" for 4xx and "error" for 5xx.
// `field` is only there when the error belongs to a form field.
{ "status": "fail", "message": "An account with this email already exists.", "field": "email" }

// Errors also include these in development
{ "statusCode": 409, "isOperational": true, "stack": "..." }
```

`204` responses have no body.

| Code  | When                                                               |
| ----- | ------------------------------------------------------------------ |
| `200` | Success with data                                                  |
| `201` | Created                                                            |
| `204` | Success with nothing to return (deletes, logout, password changes) |
| `400` | Invalid input, wrong confirmation password, or bad reset token     |
| `401` | Not logged in, or login failed                                     |
| `403` | Logged in with the wrong role                                      |
| `404` | Doesn't exist, or is a draft                                       |
| `409` | Duplicate name or email, or the set already has 30 cards           |
| `429` | Too many requests from one IP address                              |
| `500` | Unexpected server error                                            |

A wrong confirmation password is `400`, because the frontend treats `401` as "logged out".

### Error handling

Expected problems throw an `AppError` (`statusCode`, `status`, optional `field`, `isOperational: true`), and one error handler sends the response. Known library errors (a Postgres duplicate, an invalid JWT, malformed JSON) are converted to an `AppError` first. Anything else is a bug: `isOperational` is false, it's logged in full, and production only shows "Something went wrong."

## Tables

Columns are required unless marked optional. Each `id` is `BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`. Queries list their columns instead of using `SELECT *`, so a password hash can't reach a response by accident.

### users

| Column                | Rules                                                 |
| --------------------- | ----------------------------------------------------- |
| `id`                  |                                                       |
| `name`                | Up to 60 characters                                   |
| `email`               | Unique, ignoring case                                 |
| `password`            | Stores the hash                                       |
| `role`                | `student` or `admin`                                  |
| `password_changed_at` | Rejects login cookies issued before a password change |
| `created_at`          | The join date                                         |

### password_resets

| Column        | Rules                                 |
| ------------- | ------------------------------------- |
| `reset_token` | Primary key; stores the hash          |
| `user_id`     | References `users`; deleted with user |
| `expires_at`  | The row is deleted once used          |

### subjects

| Column        | Rules                                                                   |
| ------------- | ----------------------------------------------------------------------- |
| `id`          |                                                                         |
| `name`        | Up to 60 characters; unique, ignoring case                              |
| `slug`        | Unique; not `new` or `edit`                                             |
| `description` | Up to 200 characters                                                    |
| `status`      | `draft` (default) or `published`                                        |
| `created_by`  | Optional; references `users`; emptied if the admin's account is deleted |
| `created_at`  |                                                                         |

### sets

The same columns as `subjects`, plus `subject_id` (references `subjects`; deleted with the subject). Names and slugs are unique within a subject.

### flashcards

| Column       | Rules                                                                   |
| ------------ | ----------------------------------------------------------------------- |
| `id`         | Also sets the card order                                                |
| `set_id`     | References `sets`; deleted with the set                                 |
| `question`   | Up to 300 characters                                                    |
| `answer`     | Up to 1,000 characters                                                  |
| `created_by` | Optional; references `users`; emptied if the admin's account is deleted |
| `created_at` |                                                                         |

The API enforces the limit of 30 cards per set.

### test_sessions

| Column                     | Rules                                                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `id`                       |                                                                                                                   |
| `user_id`                  | References `users`; deleted with user                                                                             |
| `set_id`                   | Optional; references `sets`; emptied if the set is deleted                                                        |
| `subject_name`, `set_name` | Copied when the test is saved                                                                                     |
| `timer_seconds`            | 10–300                                                                                                            |
| `started_at`, `ended_at`   | Can't end before it starts; a student's `started_at` values are unique, so retrying a save can't duplicate a test |

### test_responses

| Column               | Rules                                                             |
| -------------------- | ----------------------------------------------------------------- |
| `test_session_id`    | References `test_sessions`; deleted with the test                 |
| `question_number`    | Order asked; primary key with `test_session_id`                   |
| `card_id`            | Optional; references `flashcards`; emptied if the card is deleted |
| `question`, `answer` | Copied when the test is saved                                     |
| `grade`              | 1–4                                                               |
| `expired`            | If true, `grade` must be 1                                        |
| `clock_ms`           | 0 or more                                                         |

### study_sessions

| Column                   | Rules                                                      |
| ------------------------ | ---------------------------------------------------------- |
| `id`                     |                                                            |
| `user_id`                | References `users`; deleted with user                      |
| `set_id`                 | Optional; references `sets`; emptied if the set is deleted |
| `card_count`             | 1–30                                                       |
| `started_at`, `ended_at` | Can't end before it starts                                 |

### Calculated, not stored

- Test scores, starting grades, last active dates and Dashboard numbers come from queries. This replaces the README's `UserCardProgress`.
- An admin's created counts come from `created_by`, so they only count content that still exists.
- When a set is deleted, its tests stay in history and still count as tests taken, but the set leaves the student's Dashboard scores.
