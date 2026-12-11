# Session Recap

_Last updated: 2026-12-11 (evening)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md).** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

Every page uses the real API. This session moved the database to **Neon**, set up **production email through Brevo**, added `npm run create-admin`, and made the server **shut down cleanly**. All committed as `f777bec`. The only uncommitted file is the user's new `.claude/.gitignore` (it ignores `teach/progress.md`; leave it to them).

**Agreed next steps, in order:** (1) **free disk space**: about 250 MB free; Claude offered `npm cache clean --force` (~6 GB in `~/.npm`), not yet answered; (2) set up **backend tests**: Vitest + Supertest on a **separate local test database** (e.g. `handbook_test`), never Neon; (3) run the testing plan's backend phases: read [testing-plan.md](testing-plan.md) and agree the phases and the independent-review parts with the user **before starting**; (4) the user adds **real content to Neon** through the admin pages; (5) deploy.

The user said "populating the neon database with mock data to run tests"; Claude explained that tests must use a local test database, and the user didn't object. Confirm if it comes up again.

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body, stayOnLoggedOut })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401 unless `stayOnLoggedOut`). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; committed).
- **Each feature has its own `services/` folder** (user): `auth/`, `account/`, `admin/users/`, `admin/dashboard/`, `admin/content/` (shared helpers in `admin/services/adminRequests.ts`), `study/`, `test/`, `dashboard/`. Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` on load (spinner; "Couldn't Load" + Try again on failure); a later 401 makes the user a guest.
- **Guests and loaders:** loaders run before route guards, so an `errorElement` sits **inside** `RequireRole` (on `/dashboard`, `/test`, `/admin`), letting the guard redirect to `/login`.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again. `useAuthForm` shows `ApiError`s by `field`. **`NavigationProgress`**: green bar after 400 ms of loading.
- **Study:** `SubjectLayout` loads all subjects and passes them via `<Outlet context>`. `contentLoaders(basePath)` in `study/page/loaders.ts` is shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. A set with no cards gives Not Found.
- **Test Mode:** `hooks/useSaveTest.ts` saves and retries (idle / saving / saved / failed); `TestSessionPage` warns on leaving until saved; `TestResults` shows the failure panel.
- **Admin content:** slugs, not ids, in every request; `loaders.ts` fetches subject, then set, then card, so a 404 says which is missing. `useContentForm` awaits `onSaved` (navigate's promise) so a form stays busy until the next page loads; `usePagedList` returns `failed`/`retry`, shown by `ListPanel`.
- **After login/signup:** `GuestOnly` (`router/guards.tsx`) does every redirect: `state.from` if `canReturnTo` allows, else a new student on `/signup` goes to `AFTER_SIGNUP_PATH` (`/study`), else `homePathFor(role)`. Pages never navigate after `login()`.
- **Admin Users and Dashboard:** types in `admin/users/types.ts` and `admin/dashboard/types.ts` (their constants are wording only; the server's copies decide). `DeleteStudentSection` awaits `navigateWithNotice`.
- **Tests:** `src/test/setup.ts` makes `fetch` fail. **`src/test/fakeApi.ts`** fakes the auth and account routes (`renderAuthApp`). `AppRoutes.test.tsx` spies on the services (`fakeContent()`, `fakeUsers()`).

### Server (`server/`)
Folders are the user's: `routes/` → `controllers/` → `models/` (all SQL), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides reset tokens), cors, `/api` rate limit, JSON, cookie-parser, routes, 404 and error handlers last.
- **`server.ts`** checks the database, listens, and on SIGINT/SIGTERM shuts down: `server.close()`, a **3 s grace** (`GRACE_MS`, under `tsx watch`'s 5 s force-kill) after which `server.closeAllConnections()`, then `pool.end()` and exit 0; a **second Ctrl+C exits at once** (code 1). Checked by script with a stuck request under `tsx` and `tsx watch`; the second Ctrl+C wasn't tested.
- **Auth middleware in `authController.ts`** (user): `protect` (sets `req.user`, else 401), `restrictTo(...roles)` (403), `identifyUser` (guests allowed, only on `cardRoutes`). 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`); a password change invalidates older cookies; bcrypt cost 12.
- **Errors:** `new AppError(message, statusCode, field?)`; `errorController.ts`'s `DUPLICATES` maps unique constraints to 409 + field (except `test_sessions_start_unique`, handled by `ON CONFLICT DO NOTHING`).
- **Migrations:** 002 has the `natural_sort` ICU collation, 009 the `test_scores`/`latest_scores` views, 010 one test per student per start time. `scripts/migrate.ts` records runs in `schema_migrations`.
- **`config/env.ts`** reads every variable: `isProduction`, `port`, `clientOrigin`, `databaseUrl`, `jwtSecret`, `mailtrap` (four `MAILTRAP_EMAIL_*`, optional), **`brevo`** (`BREVO_SMTP_LOGIN` + `BREVO_SMTP_KEY`; **throws in production if missing**), **`emailFrom`** (`EMAIL_FROM`; required in production; dev default `SWE Handbook <no-reply@example.com>`).
- **Email (`utils/sendEmail.ts`):** `makeTransporter()` picks **Brevo in production** (`smtp-relay.brevo.com:587`, `requireTLS: true`; host and port are constants, not env) and **Mailtrap in development** (never in production; Brevo never in development even though `.env` has its keys). Without a transporter (dev, no Mailtrap) the email is printed in the terminal. Templates in `utils/emails.ts` (`welcomeEmail`, `passwordResetEmail`; text + inline-styled HTML; in both, the fallback link sits on its own line below its sentence). `authController`'s `sendInBackground` sends without awaiting and only logs failures.
- **`scripts/createAdmin.ts`** (`npm run create-admin`): needs a TTY; prints the target database's name and host (no password); asks name, email (re-asks if taken, via `userModel.getLogin`), and a hidden password twice (raw-mode `askHidden`); reuses `validUserName`/`validEmail`/`validNewPassword` and `hashPassword`; Ctrl+C exits cleanly at any prompt. Works in production, unlike the seed; there, run `node dist/scripts/createAdmin.js`, since `tsx` is a dev dependency.
- `BIGINT` ids arrive as strings; use `COUNT(...)::int` and quoted camelCase aliases; `ORDER BY` from fixed maps; URL params as a `type`, not an `interface`.

## Decisions and their reasons

2026-12-11, this session (all the user's choice unless noted):
- **Neon holds the real content; tests never touch it.** The local `handbook` database keeps the seed data for trying the app; tests get their own local database. The Neon project was created with **"Just Postgres"** (no Better Auth, storage, functions, AI Gateway or realtime: the app has its own auth and no uploads).
- **Neon has no seed data.** The seed's known-password accounts and example content don't belong there; the first admin came from `create-admin` (the user created theirs).
- **Production email: Brevo via nodemailer, not Resend and not Gmail.** Resend was **uninstalled** (it needs a domain, and the user won't buy one). A dedicated Gmail account was considered and **rejected** (the user didn't want to create one). Brevo's free tier allows ~300 emails a day over SMTP.
- **Sender domain: `swehandbook.diapr.org`**, a subdomain of **diapr.org**, the user's other project's domain (DNS on **Namecheap BasicDNS**). Four records were added (brevo-code TXT, DMARC TXT, two DKIM CNAMEs); Claude confirmed them live with `dig`. The user asked whether a subdomain looks odd to employers; Claude said no (the sender name shows first, and subdomains are common in portfolios).
- **Development email stays in Mailtrap** (earlier decision, reaffirmed): the user signed up in dev, got no real email, and that's intended.
- **Earlier:** a failed test save keeps the student on the results page; duplicate tests are prevented by start time; new students go to `/study` after signup; signup logs in straight away (email verification explained, not wanted; don't raise it again); services per feature; Resources hardcoded (don't propose a Resources API); the same-second JWT gap stays; mock-dependent tests were deleted while connecting, **except the auth tests, which are adapted** (`AuthPages.test.tsx`, `AccountSettings.test.tsx`). Old cases for rewriting tests: Study/Test at `7af7bf4`, `ContentPages.test.tsx` at `86a7795`, `Dashboard.test.tsx` and `trackRecord.test.ts` at `67eb028`, `UsersPages.test.tsx`, Users `loaders.test.ts` and `AdminDashboard.test.tsx` at `b88f1c4`.
- **Older:** controllers imported whole; CRUD model names (`countX` stays); routers are default exports; empty lists are 200; guests get 3 cards from `…/cards` but all from `…/cards/study`; no ORM, `hpp`, `catchAsync`, Docker, or Postgres/Postman MCP; hashes in a `password` column, so queries list their columns; `created_by` only, no counters; dropped: Resources search, account suspension, role management, card search.
- **pgAdmin abandoned:** the user's Mac can't run a pgAdmin new enough for Postgres 19 (error `'ServerManager' object has no attribute 'user_info'`). Suggested instead: the Microsoft "PostgreSQL" VS Code extension (or "Database Client"), TablePlus, `psql`, or Neon's web Tables page.

## Open items

1. **Untested.** No server tests at all; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and test saving. Client code without tests: Study pages and session, Test pages, `useSaveTest`, `TestHistory` errors, the Dashboard loader and page, the services, `RouteError`, `NavigationProgress`, the admin content pages with `contentService`, `usePagedList`'s `failed`/`retry`, `useContentForm`'s busy state, the admin Users pages and loaders, the admin Dashboard; email (`emails.ts`, `sendEmail.ts`, `sendInBackground`); and **this session's** `server.ts` shutdown, `scripts/createAdmin.ts` and the Brevo branch of `sendEmail.ts` (all checked by script only).
2. **Disk space is critical:** ~250 MB free on a 113 GB drive. `~/.npm` is 6.2 GB, `~/Library/Caches` 4.7 GB. Claude offered to run `npm cache clean --force`; no answer yet. Needed before installing Supertest.
3. **The server's `.env` is the user's:** print variable names only (`grep -oE '^[A-Z_]+='`), never values. It now has `DATABASE_URL` (Neon), a `# Local: DATABASE_URL=` comment (local), `BREVO_SMTP_LOGIN`, `BREVO_SMTP_KEY` and `EMAIL_FROM`; the user removed `RESEND_API_KEY`.
4. **`pg` prints a "SECURITY WARNING"** about `sslmode=require` on every start. Claude suggested changing it to `sslmode=verify-full` in the Neon string; the user hasn't answered.
5. **Production email was tested once:** a welcome email sent through a production-mode server on port 3999 reached the user's Gmail (user: "looks good"; inbox or spam not stated). The test accounts were deleted, so Neon has only the user's admin. Links in emails use `CLIENT_ORIGIN` (localhost until deployment).
6. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` in the host's settings; `trust proxy`; frontend and API on one site for the cookies; `BREVO_SMTP_LOGIN`, `BREVO_SMTP_KEY`, `EMAIL_FROM`, `CLIENT_ORIGIN` and `DATABASE_URL` in the host's settings; README instructions. The site could live on `swehandbook.diapr.org`. **Vercel runs Express as serverless functions** (the `listen` and shutdown code wouldn't run; it needs a different setup); Render or Railway run `server.ts` as is. Not decided.
7. Consider rate limiting by user (a class may share one IP address).
8. The seed has no test history, so a seeded student's Dashboard starts empty.
9. **A test can't be saved if the student's clock is more than 5 minutes ahead** (`validateSession.ts`). Mentioned once to the user; no answer.
10. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer.
11. **Footer links are placeholders** (`dummypage`); the user will add the URLs; external ones need `<a>`.
12. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep).
13. **`client/.vitest/json/output.json` is tracked by git** and can change on test runs; restore it with `git checkout -- .vitest`.
14. **Small carried-over items:** the 3 s timer is duplicated in `useNotice`/`FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; admin button labels "Add card"/"Edit subject" (user: later); the admin Sort menu shows the old choice until the load finishes; the `vite build` chunk-size warning.

The roadmap has no boxes ticked, even for built work; don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. For the backend and connecting, they take each slice whole; give a reading order after each.
- **Learning SQL, knows MongoDB/Mongoose.** Explain new SQL line by line the first time, with JS/Mongoose comparisons. Not explained yet: views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER`, transactions.
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked. For setup questions (pgAdmin, Neon, DNS, Brevo), give click-by-click steps.
- **Tests only when they ask** (memory). **Don't start agents unasked**; they watch token costs and hit usage limits.
- **They do browser checks themselves** (memory). Local logins: `student@example.com` / `admin@example.com`, `password123` (local `handbook` database only).
- They edit files mid-session, run parallel sessions and commit between messages; check `git log` before saying what's uncommitted. Re-read a file before changing it.
- They answer tersely; give a recommendation, not a survey. When they reverse something (this session: Resend → Gmail → Brevo), say so in one line and do it.
- **Don't use `git mv`, `git rm` or `git add`.** They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked and points out new files to include. **Only the user can run `/refresh`.**
- No `.at()` in `client/`. Check color contrast.
- **Personal data:** the user explicitly asked for one test signup with their Gmail address; don't reuse it in other external requests without asking.
- **Shell:** absolute paths; zsh (quote globs); macOS `sed` has no `\b`. Run Prettier only on changed files; from `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`. Filter `pg`'s SSL warning out of command output.
- **Checking against a real server:** **`server/.env` points at Neon, so always override `DATABASE_URL`** with a temporary local database (`createdb`; PATH `/Applications/Postgres.app/Contents/Versions/latest/bin`), `PORT=3999`, migrate, seed, `npx tsx server.ts`; drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:3999 -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For TTY scripts, `script -q /dev/null <cmd>` with timed `printf` input works. For client code, a temporary Vitest config (no setup file, `VITE_API_URL` in `test.env`) with a test that wraps `fetch` to keep the login cookie works well; delete both afterwards.

## Verification status

2026-12-11, at `f777bec`:
- `client/`: `tsc`, `lint` and `npm run build` **pass** (the build keeps its chunk-size warning). The full test suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations ran on Neon (and earlier on the local `handbook` database).
- Brevo's login was verified with `transporter.verify()`, and one real welcome email reached the user's Gmail.
