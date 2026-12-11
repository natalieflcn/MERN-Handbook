# Session Recap

_Last updated: 2026-12-11_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend UI and the whole backend API are built, **every page is connected to the API** (no mocks left; Resources stays hardcoded), and **development email works** through Mailtrap. All committed as of `31d8841` (2026-12-11).

**Next, in the agreed order: real content, final testing, deploy.** Nothing specific was chosen for the next session, so ask. Final testing means the testing plan's backend phases (open item 1) plus new client tests; read [testing-plan.md](testing-plan.md) and ask before starting. Resend for production email comes with deployment (open item 3).

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body, stayOnLoggedOut })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401 unless `stayOnLoggedOut`). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; committed).
- **Each feature has its own `services/` folder** (user): `auth/` (`authService.ts`, `apiUser.ts`), `account/`, `admin/users/` (`userService.ts`), `admin/dashboard/` (`adminDashboardService.ts`), `admin/content/` (`contentService.ts`; its request helpers, shared with the other admin services, are in `admin/services/adminRequests.ts`), `study/`, `test/` (`testService.ts`), `dashboard/` (`dashboardService.ts`). Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` when the app loads (spinner meanwhile, "Couldn't Load" + Try again if it fails); a later 401 makes the user a guest. `/logout` waits for the API.
- **Guests and loaders:** loaders run *before* the route guards, so a guest's fails with a 401. The fix is an `errorElement` **inside** `RequireRole`, so the guard still renders and redirects to `/login`. `/dashboard` (in `StudentRoutes`), `/test` and `/admin` all have one.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again (revalidates). `useAuthForm` shows `ApiError`s by `field`.
- **`NavigationProgress`** (in `MainContent`): a thin green bar at the top while a page loads, after 400 ms.
- **Study:** `SubjectLayout` has its own loader (all subjects) and passes them down with `<Outlet context>`. Page loaders come from `contentLoaders(basePath)` in `study/page/loaders.ts`, shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. A set with no cards gives a Not Found page instead of a session.
- **Test Mode:** types in `test/types.ts`. `hooks/useSaveTest.ts` saves and retries (`status`: idle / saving / saved / failed); `TestSessionPage` warns on leaving until `saved`; `TestResults` shows the failure panel, and the score change (from the API) once saved. `TestHistory` and its results dialog show an error if they can't load (the dialog has Try again).
- **Admin content:** slugs, not ids, go into every request; `loaders.ts` fetches the subject, then the set, then the card, so a 404 can say which is missing. `useContentForm` awaits `onSaved` (which returns `navigate`'s promise), so a form stays busy until the next page loads: otherwise a second click could save twice, or save to a URL a rename just changed. `usePagedList` returns `failed` and `retry`; `ListPanel` shows them as "Couldn't load the list." + Try again. `useContentForm` and `DeleteAction` read `ApiError`.
- **Dashboard:** types in `dashboard/types.ts`. `NEEDS_REVIEW_BELOW` there is only wording; the server's copy in `utils/dashboard.ts` decides.
- **After login/signup:** `GuestOnly` (`router/guards.tsx`) does every redirect: back to `state.from` if `canReturnTo` allows it, else a student on `/signup` goes to `AFTER_SIGNUP_PATH` (`/study`, in `auth/homePath.ts`), else `homePathFor(role)` (`/dashboard` or `/admin/dashboard`). Pages never navigate themselves after `login()`, which would start a competing navigation.
- **Admin Users and Dashboard:** types in `admin/users/types.ts` (`StudentProfileData` = summary + stats, from one `GET /admin/users/:id`) and `admin/dashboard/types.ts` (with `TOP_ROWS`, `ACTIVE_DAYS`, `MIN_STUDENTS_FOR_STRUGGLING`: wording only, the server's copies decide). `userLoader` fetches the user, then (students only) page 1 of their tests; both `or404`. The admin Dashboard's calendars use `toActivity` from `dashboard/loader.ts`. `DeleteStudentSection` awaits `navigateWithNotice`, so it stays busy until the Users page loads.
- **Tests:** `src/test/setup.ts` makes `fetch` fail, so tests never reach the real server. **`src/test/fakeApi.ts`** stands in for the API's auth and account routes (started by `renderAuthApp`); extend it for other routes. `AppRoutes.test.tsx` spies on `dashboardService.getDashboard` and on `contentService`, `userService` and `adminDashboardService` (`fakeContent()`, `fakeUsers()`).

### Server (`server/`)
The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **Auth middleware is in `authController.ts`** (user): **`protect`** checks the JWT cookie and sets `req.user` (`id`, `role`) or responds 401; **`restrictTo(...roles)`** goes after it and responds 403; `identifyUser` is `protect` that lets guests through, only on `cardRoutes`.
- **Login:** a 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`). Any password change makes older cookies invalid. Passwords: bcrypt, cost 12.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`; `adminRoutes` → `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`.
- **Other middleware:** `addSlug`; `limitCards` (3 cards for guests).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts`'s `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there (except `test_sessions_start_unique`, which `createTest` handles with `ON CONFLICT DO NOTHING`).
- **Migration 009** has two views, `test_scores` and `latest_scores`; averages and Dashboard numbers come from these. Migration 002 has the `natural_sort` collation. **Migration 010** allows one test per student per start time.
- **Email:** `utils/sendEmail.ts` sends an `Email { to, subject, text, html }` with a nodemailer transporter to **Mailtrap's test inbox** (`env.mailtrap`, from the four `MAILTRAP_EMAIL_*` variables; listed in `.env.example`). Without them, development prints emails in the terminal; **production sends nothing yet** (logs an error). Templates in `utils/emails.ts`: `welcomeEmail` and `passwordResetEmail` (text + HTML, tables and inline styles, dark `#0f0f0f` background, white card, `{SWE}` in the logo's `#20b621` JetBrains Mono + "Handbook" in Space Grotesk via a Google Fonts `<link>` that Gmail/Outlook ignore, green button, a fallback link under each button; names go through `escapeHtml`). The sender `no-reply@swehandbook.dev` is a placeholder. `authController`'s `sendInBackground` sends without awaiting and only logs failures, so a reset request responds the same, equally fast, whether or not the account exists, and a failed email can't break signup. `getLogin` returns `name` for the greeting; the reset email's "30 minutes" is `passwordResetModel.MINUTES_VALID`.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map. Give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

2026-12-11, this session:
- **Mailtrap (nodemailer) in development now, Resend in production later** (user). Resend's SDK can't send to Mailtrap's SMTP inbox; the user chose two senders over Resend-only with `delivered@resend.dev`. The user wants templates checked in the Mailtrap sandbox, never sent to real addresses.
- **New students go to /study after signing up** (user): their Dashboard is empty. Logging in still goes to the role's dashboard.
- **Signing up logs the user in straight away** (intentional, `signUp` calls `logIn`). Claude explained email verification as the alternative and recommended keeping it as is; the user didn't ask for verification.
- **Email copy edited by the user:** Check Your Email says "If there is an account registered to …"; titles are Title Case ("Check Your Email", "Reset Your Password"). The email address uses `break-words`, not `break-all`.

Earlier on 2026-12-11 (all user-approved):
- **A failed test save keeps the student on the results page** with Try again, and leaving asks first: unlike a study session, a lost test matters.
- **Duplicate tests are prevented by start time:** if a save works but the reply is lost, Try again would otherwise save it twice and skew averages.

Older:
- **Services in each feature, not one `src/services/` layer** (user): matches the feature folders.
- **Resources stay hardcoded** (user). Don't propose a Resources API.
- **The same-second JWT gap stays** (user): a token made in the same second as a password change still works; fixing it isn't worth it.
- **Delete mock-dependent tests while connecting** (user): remove each page's mock data, mock API and the tests relying on them. **Exception: the auth tests are adapted, never deleted** (`auth/pages/AuthPages.test.tsx`, `account/page/AccountSettings.test.tsx`). For the rest, the agreed advice is to write new tests from scratch now that every page is connected, using the old files as a list of cases: Study and Test in git at `7af7bf4`; `ContentPages.test.tsx` at `86a7795`; `Dashboard.test.tsx` and `trackRecord.test.ts` at `67eb028`; `UsersPages.test.tsx`, the Users `loaders.test.ts` and `AdminDashboard.test.tsx` at `b88f1c4`.
- **Controllers are imported whole** (user): `import * as subjectController`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. Routers are default exports (`healthRoutes.ts` still uses a named one).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` but every card from `…/cards/study`** (user): an incentive, not protection.
- **No ORM** (raw SQL here; Claude suggested Prisma for the next project). **No `hpp`** and **no `catchAsync`** (not needed on Express 5). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns. **`created_by` only, no counters** (user).
- **Claude's choices, not discussed much:** unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; login allows 30 failed tries per 15 minutes per IP.
- **Dropped (user):** Resources search, account suspension, role management, card search.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up).

## Open items

1. **Untested.** The whole server has no automated tests; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and saving tests. The user chose to connect the frontend first. Most newly connected client code has none either: the Study pages and session, Test pages, saving and retrying tests (`useSaveTest`), `TestHistory`'s load errors, the Dashboard's loader and page, the services, `RouteError`'s Try again, `NavigationProgress`, the admin content pages (connected 2026-12-11; `ContentPages.test.tsx` deleted, old cases in git at `86a7795`) with `contentService`, `usePagedList`'s `failed`/`retry` and `useContentForm` staying busy while the next page loads; the admin Users pages (lists, profile, editing, setting a password, deleting) with `userService` and their loaders, and the admin Dashboard's page, loader and service (old cases at `b88f1c4`); and email (`emails.ts`, `sendEmail.ts`, `sendInBackground`; the user checked both emails in Mailtrap); the graceful shutdown in `server.ts` and `scripts/createAdmin.ts` (2026-12-11; both checked by script only); the Brevo branch of `sendEmail.ts`. Claude checked every connected page by script against a real server on a temporary database.
2. **The server's `.env` is the user's:** Claude prints variable names only (`grep -oE '^[A-Z_]+='`), never values. A stray line there once leaked a value into output.
3. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` set in the host's settings (otherwise the site calls localhost); `trust proxy`; frontend and API on one site for the cookies; production email is **built** (user, 2026-12-11: Resend uninstalled, Gmail considered and dropped): nodemailer sends through **Brevo**'s SMTP (`smtp-relay.brevo.com:587`, `requireTLS`; constants in `sendEmail.ts`) from `EMAIL_FROM` (`SWE Handbook <no-reply@swehandbook.diapr.org>`, a subdomain of the user's other domain diapr.org, DNS on Namecheap, records checked live); `BREVO_SMTP_LOGIN`/`BREVO_SMTP_KEY` and `EMAIL_FROM` are required in production (`env.ts`); the login was verified, no real email sent yet; set all three in the host's settings; create the first admin with `npm run create-admin` (added 2026-12-11; in production, `node dist/scripts/createAdmin.js`, since tsx is a dev dependency); running the migrations; README instructions.
4. Consider rate limiting by user, since a class may share one IP address.
5. The seed has no test history, so a student's Dashboard starts empty (the user has been told).
6. **A test can't be saved if the student's clock is more than 5 minutes ahead** (`validateSession.ts` rejects it). Not raised with the user.
7. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer yet.
8. **Disk space is tight** (1.4 GB free on 2026-12-11). Warn before large downloads.
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. **Email verification** was explained, not requested (see Decisions); don't raise it again unless asked.
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and can change on test runs; Claude restores it with `git checkout -- .vitest`. Not raised with the user.
13. **Small carried-over items** (none urgent): the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on admin lists shows the old choice until the load finishes; `vite build` warns about a large chunk.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices, but **for the backend, and so far for connecting, they take each slice all at once**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with JavaScript or Mongoose comparisons. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet** (`ON CONFLICT DO NOTHING` got one sentence).
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Don't start agents unasked.
- **They do browser checks themselves** (memory). Logins: `student@example.com` / `admin@example.com`, `password123`.
- **They edit files mid-session**, run parallel sessions, and may commit between messages (and trim the commit message), so check `git log` before saying what's uncommitted. Re-read a file before changing it.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it. If an instruction would backfire, explain before doing it.
- **Don't use `git mv`, `git rm` or `git add`**: a partly staged tree once made their commit miss most of the work. They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. **Only the user can run `/refresh`**; Claude can't invoke it.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed, not folders (some test files aren't formatted). From `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`.
- **Checking against a real server:** `createdb` a temporary database (add `/Applications/Postgres.app/Contents/Versions/latest/bin` to PATH), set `DATABASE_URL` and `PORT=3999`, then migrate, seed and start (`npx tsx server.ts`); drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:3999 -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For client code, a temporary Vitest config (no setup file, `VITE_API_URL` in `test.env`) and a test that wraps `fetch` to keep the login cookie and renders real pages or `AppRouter.routes` works well; delete both afterwards.

## Verification status

2026-12-11, at `31d8841`:
- `client/`: `tsc`, `lint` and `npm run build` **pass**. Affected tests pass (`src/router`, `admin`, `dashboard`, `study`: 731; `auth`, `account`, `router` after the signup change: 126). The full suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations have run on the local `handbook` database.
- Users and the admin Dashboard were checked by script against a real server on a temporary database (since dropped). The emails were checked by the user in Mailtrap, not by Claude.
