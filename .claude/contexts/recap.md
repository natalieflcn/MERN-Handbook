# Session Recap

_Last updated: 2026-12-10 (fourth refresh of the day)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The backend's agreed design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before any backend work.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend was finished at `fb2aa57`. This session planned the backend and built its start; none of it is committed yet (the user commits).

The first five backend steps, agreed with the user:
1. API contract: **done**.
2. Express server: **done**.
3. PostgreSQL and the connection: **done**.
4. Migrations (8 tables) and seed data: **done**; both have run on the local `handbook` database.
5. First page end to end: **backend half done** (`GET /api/v1/subjects`).

**Next: the frontend half of step 5.** Connect `/study` and its sidebar to `GET /api/v1/subjects`, with loading and "Couldn't load" states. After that: Phase 7, authentication, since most other endpoints need to know who is logged in.

What the next step involves:
- `features/study/page/loaders.ts` `subjectsLoader` (shared by `/study` and `/test`) returns `SUBJECTS`; `SubjectLayout.tsx` passes `SUBJECTS` to `SubjectSidebar`.
- The mock shape is `Subject { id, sets: FlashcardSet[] with cards }` and uses `id` in URLs. The API sends `id` (a numeric string), `slug`, and sets with `cardCount` instead of `cards`. So links must use `slug`, and counts must come from `cardCount` (`countCards`, `searchSets`, `SubjectCard`, `SetCard`, `SubjectHeader`, the sidebar).
- Subject and set pages, sessions, test history and the Dashboard still read the mock. The seeded slugs equal the mock ids, so URLs work in both.
- The Vite dev server is at `localhost:5173`; CORS already allows it. A future API helper needs `credentials: "include"`, must read `body.data.data`, and must turn error bodies into something the forms can use (`message`, `field`).

## Code architecture (`server/`)

The folders are the user's: `routes/` → `controllers/` → `models/` (SQL lives here), plus `config/` and `utils/`. Claude added `migrations/`, `scripts/` and `seeds/`.

- **`server.ts`**: checks the database, listens, shuts down cleanly. **`app.ts`**: Express only (user's split). Order: helmet, morgan, cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **`config/env.ts`** loads `.env` with dotenv; everything reads `env`. New variables also go in `.env.example`. **`config/db.ts`**: the `pg` pool. **`config/rateLimit.ts`**: 500 requests / 15 min / IP.
- **`utils/AppError.ts`**: `new AppError(message, statusCode, field?)`. **`controllers/errorController.ts`**: `handleNotFound`, and `handleError`, whose `toAppError` converts known library errors. Postgres duplicates (code `23505`) and JWT errors **aren't converted yet**; add them with the first endpoint that needs them.
- **`scripts/migrate.ts`** runs new `migrations/NNN_name.sql` files, each in a transaction, and records them in `schema_migrations`. **`scripts/seed.ts`** + **`seeds/content.ts`**.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase (`AS "cardCount"`).
- The unique indexes on name and email use `lower(...)`, so look users up with `WHERE lower(email) = lower($1)`. `users_email_unique`, `subjects_name_unique` and `sets_name_unique` are the constraint names to map to form fields.

## Decisions and their reasons

Those already in api-design.md aren't repeated.

- **No `hpp`** (user): it silently does nothing on Express 5. **No `catchAsync`** (user, after first asking for it): Express 5 forwards async errors itself.
- **No Docker** (user doesn't have it). **No Postgres or Postman MCP**: `psql` and `curl` do the job. Playwright MCP may be useful later, but costs tokens.
- **The JWT holds only the user id** (user): middleware sets `req.userId`, and roles are looked up in the database.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns.
- **`created_by` only, no counters** (user): created counts cover only content that still exists. The mock still counts deleted content. Suggested to the user: the admin Dashboard's "In Total" counts every card, including ones whose creator was deleted.
- **A separate `password_resets` table** (user, after asking why).
- `test_responses` also has `UNIQUE (test_session_id, card_id)`, which Claude added.
- **`slugify` package** (user), not installed yet. We still check for duplicates and the reserved slugs.
- **Dropped earlier (user):** Resources search, account suspension, role management, card search. Don't propose them again.
- **Backend tests will use Vitest + Supertest** with a separate test database.

## Open items

1. **At login (Phase 7):** `Secure` cookies off in development (Safari refuses them on http localhost); a stricter login rate limit; reissue the cookie after a password change and reject older ones (`password_changed_at`; JWT `iat` is in whole seconds); keep reset tokens out of the morgan logs; bcrypt ignores anything past 72 bytes; consider rate limiting by user, since a class may share one IP.
2. **At deployment:** `NODE_ENV=production` (otherwise stack traces leak); `trust proxy`; frontend and API on one site for the cookies; a way to create the first real admin, since the seed refuses to run in production.
3. **Not decided:** the date format in JSON (the frontend uses epoch milliseconds; `pg` gives `Date`s, which become ISO text).
4. **ESLint and the format hook don't cover `server/`.** Mentioned to the user; no answer yet.
5. **Disk space is tight** (2.8 GB free on 2026-12-10; it had fallen to 0.9 GB). Warn before large downloads.
6. **Untested (no written tests):** the whole server. Claude checked each piece by hand.
7. **The frontend's roughly 1,800 tests rely on the mocks**, so connecting pages will break some.
8. Deferred frontend work (user): wiring Study, Test and the Dashboard to the API; a global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` in `admin/dashboard/mockAdminData.ts` vs `auth/mockStudentActivity`).
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. **Split `ContentPages.test.tsx` (about 4,200 lines) and `UsersPages.test.tsx` (about 2,600)** by page next time they're worked on.
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and changes on every test run. Not raised with the user yet.
13. **Small carried-over items** (none urgent): `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`; the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on URL-backed lists shows the old choice until the load finishes.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reads it in **small slices: one per "continue"** (for example, one table per migration), with a reading order after each.
- **They're learning SQL and know MongoDB.** Explain new syntax line by line the first time it appears, with small examples and JavaScript comparisons. They ask "why" often; answer fully before moving on, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Say when something isn't worth it, and don't start agents unasked.
- **They do browser checks themselves** (memory). Don't list a browser pass as remaining work.
- They edit files mid-session and run **parallel sessions**. Re-read before editing, and don't touch another session's files.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs (`--include='*.ts'`), and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed.
- **Checking database rules:** use `BEGIN … ROLLBACK`, or a temporary database through `DATABASE_URL`, never the user's data.

## Verification status

2026-12-10, uncommitted on top of `fb2aa57`:
- `client/`: `tsc`, `lint` and `build` **pass** (nothing changed there this session; tests not run).
- `server/`: `npm run build` **passes**. The server starts, connects, and returns the 4 seeded subjects from `GET /api/v1/subjects`. All 8 migrations also ran on an empty database.
