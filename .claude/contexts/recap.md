# Session Recap

_Last updated: 2026-12-11_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend UI and the whole backend API were finished at `7af7bf4`. **We're now connecting the frontend to the API. Done: auth, Account Settings, Study, and Test Mode's content. ** Commit `4c4d21c` (pushed) holds only the server changes and the deleted files, because Claude had staged the deletions with `git rm` and VS Code commits only what's staged. The rest of the client work was still uncommitted when this was written.

**Test Mode's results and history are now connected too** (2026-12-11; the "For Test Mode" list below is done, except that `testHistory.ts` and `studyHistory.ts` stay, as types only, until the admin pages are connected). **The student Dashboard is connected too** (`dashboard/services/dashboardService.ts`, `types.ts`; `scores.ts` and `scores.test.ts` now only serve the mock admin students, so delete them with the admin Users mocks). **Next:** then the admin pages (content, Users, admin Dashboard). After that, the order given to the user: add real content, final testing, deploy.

For Test Mode:
- Add `features/test/services/testService.ts` for `POST`/`GET …/test-sessions`, `GET …/test-sessions/:id` and `GET …/track-record`. Replace `features/test/data/testHistory.ts`, `data/attemptsApi.ts` and the calculations in `trackRecord.ts` that the API now does. Users: `test/loaders.ts`, `TestSessionPage.tsx` (save, and the previous score), `TestHistory.tsx` (its `setId` prop is really the set's **slug**, a stopgap).
- Until then, results live in memory keyed by **slug** (`subjectId: subject.slug, setId: set.slug`), which equals the mock ids, so the mock Dashboard keeps working.
- API names: `expiredCount` / `questionCount` (frontend: `expired` / `total`); lists send `pagination` + `data.data`; dates are ISO text (frontend: epoch ms). `POST` takes `timerSeconds`, `startedAt`, `endedAt`, `responses: [{ cardId, grade, expired, clockMs }]`; the server copies the question text.
- Decide what happens when saving a test fails: unlike a study session, a lost test matters, so offer a retry.

**Guests and loaders:** loaders run before the route guards, so a guest's fails with a 401. The fix is an `errorElement` *inside* the guard (`/dashboard` in `StudentRoutes`; `/test` and `/admin` already had one), so `RequireRole` still redirects to `/login`.

For the rest:
- Dashboards send `testTimes` / `studyTimes`; the frontend turns those into calendars and streaks, because it knows the time zone.
- Admin lists use `results` + `pagination` + `data.data` (frontend: `Page { items, total, page, pageCount, pageSize }`); API `?query=&sort=&direction=` (the frontend's own URLs use `q` and `dir`); `?role=admin` (frontend URL: `admins`).

**Mocks still in use**, to delete as their pages are connected: `study/data/mockStudyData.ts` (`SUBJECTS`, types `MockSubject` / `MockSet`) and `study/data/studyHistory.ts` (Dashboard); `auth/mockUsersApi.ts` (was `authApi.ts`) and `auth/mockStudentActivity.ts` (admin Users and Dashboard); `content/contentApi.ts` (admin content); `admin/dashboard/mockAdminData.ts`. Meanwhile the admin Users page doesn't list real accounts, deleting a student there fails, and finished study sessions don't show on the Dashboard.

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; meant to be committed).
- **Each feature has its own `services/` folder** (user): `auth/services/authService.ts` + `apiUser.ts` (`toUser`), `account/services/accountService.ts`, `admin/users/services/userService.ts` (`createAdmin` so far), `study/services/studyService.ts`. Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` when the app loads (spinner meanwhile, "Couldn't Load" + Try again if it fails); a later 401 makes the user a guest. `/logout` waits for the API.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again (revalidates). Loaders turn a 404 into `notFound(...)`. `useAuthForm` shows `ApiError`s by `field`.
- **`NavigationProgress`** (in `MainContent`): a thin green bar at the top while a page loads, after 400 ms. This is the global loading indicator that was deferred.
- **Study:** `SubjectLayout` has its own loader (all subjects) and passes them down with `<Outlet context>`; `StudyHome` / `TestHome` read `useOutletContext`. Page loaders come from `contentLoaders(basePath)` in `study/page/loaders.ts` and are shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. URL params are `:subjectSlug` / `:setSlug`; sets have `cardCount`, and cards are loaded separately. A set with no cards gives a Not Found page instead of a session. `startingBoxes(cards)` uses each card's `lastGrade`.
- **Tests:** `src/test/setup.ts` makes `fetch` fail, so tests never reach the real server. **`src/test/fakeApi.ts`** stands in for the API's auth and account routes (`addAccount`, `getAccount`, `resetFakeApi`; started by `renderAuthApp`); extend it for other routes.

### Server (`server/`)
The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **Auth middleware is in `authController.ts`** (user; `middleware/auth.ts` is gone): **`protect`** checks the JWT cookie and sets `req.user` (`id`, `role`) or responds 401; **`restrictTo(...roles)`** goes after it and responds 403; `identifyUser` is `protect` that lets guests through, only on `cardRoutes`. Applied at the top of `adminRoutes`, `meRoutes` and `testSessionRoutes`, and per route in `setRoutes`.
- **Login:** a 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`). Any password change makes older cookies invalid (tested all three ways). Passwords: bcrypt, cost 12.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`; `adminRoutes` → `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`.
- **Other middleware:** `addSlug`; `limitCards` (3 cards for guests).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts`'s `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there.
- **Migration 009** has two views, `test_scores` and `latest_scores`; averages and Dashboard numbers come from these. Migration 002 has the `natural_sort` collation.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map. Give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

This session:
- **Services in each feature, not one `src/services/` layer** (user): matches the feature folders.
- **Resources stay hardcoded** (user): removed from the roadmap and the README's entities. Don't propose a Resources API.
- **The same-second JWT gap stays** (user): a token made in the same second as a password change still works. Setting `password_changed_at` back 1 second would widen it; the real fix (the date inside the JWT) isn't worth it.
- **Delete mock-dependent tests while connecting** (user): remove each page's mock data, mock API and the tests relying on them. **Exception: the auth tests are adapted, never deleted** (user, 2026-12-11): `auth/pages/AuthPages.test.tsx` and `account/page/AccountSettings.test.tsx`, recovered after Claude deleted them. For Study and Test, the agreed advice is to write new tests from scratch once every page is connected, using the old files (in git at `7af7bf4`) as a list of cases.
- **"Average Score"** (user) in the Dashboard's `SummaryTiles`.

Earlier:
- **Controllers are imported whole** (user): `import * as subjectController`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. Routers are default exports (`healthRoutes.ts` still uses a named one).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` but every card from `…/cards/study`** (user): an incentive, not protection.
- **No ORM** (raw SQL here; Claude suggested Prisma for the next project). **No `hpp`** and **no `catchAsync`** (not needed on Express 5). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns. **`created_by` only, no counters** (user).
- **Claude's choices, not discussed much:** unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; login allows 30 failed tries per 15 minutes per IP.
- **Dropped (user):** Resources search, account suspension, role management, card search.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up).

## Open items

1. **Untested.** The whole server has no automated tests; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and saving tests. The user was asked and chose to connect the frontend first. Most newly connected client code has none either (the auth pages and Account Settings do, 37 tests): the Study pages and session, Test pages, services, `RouteError`'s Try again, `NavigationProgress`, and Test Mode's results and history (`testService`, `useSaveTest`'s failed save and retry, `TestHistory`'s load errors; connected 2026-12-11, checked only by script), and the Dashboard's loader and page (`Dashboard.test.tsx` was deleted; script check only). Claude checked auth and Study by script against a real server on a temporary database.
2. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` set in the host's settings (otherwise the site calls localhost); `trust proxy`; frontend and API on one site for the cookies; real email; a way to create the first admin (the seed refuses to run in production); README instructions.
3. Consider rate limiting by user, since a class may share one IP address.
4. The seed has no test history, so Dashboards will be empty until a student takes a test. Not raised with the user.
5. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer yet.
6. **Disk space is tight** (2.1 GB free on 2026-12-10). Warn before large downloads.
7. Two copies of the mock activity data (`STUDENT_ACTIVITY` in `mockAdminData.ts` vs `mockStudentActivity.ts`): goes away once the admin pages are connected.
8. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
9. **`ContentPages.test.tsx` (about 4,300 lines) and `UsersPages.test.tsx` (about 2,600)** rely on mocks, so they go when the admin pages are connected.
10. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
11. **`client/.vitest/json/output.json` is tracked by git** and changes on every test run; Claude restores it with `git checkout -- .vitest`. Not raised with the user.
12. **Small carried-over items** (none urgent): `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`; the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on admin lists shows the old choice until the load finishes.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices, but **for the backend, and so far for connecting, they take each slice all at once**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with JavaScript or Mongoose comparisons. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet**.
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Don't start agents unasked.
- **They do browser checks themselves** (memory). Logins: `student@example.com` / `admin@example.com`, `password123`.
- **They edit files mid-session** and run parallel sessions. Re-read a file before changing it.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it. If an instruction would backfire, explain before doing it (the 1-second change).
- **Don't use `git mv`, `git rm` or `git add`**: a partly staged tree made their commit miss most of the work. They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed, not folders (some test files aren't formatted, so it makes noise). From `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`.
- **Checking against a real server:** create a temporary database, set `DATABASE_URL`, then migrate, seed and start (`npx tsx server.ts`) on another `PORT`; drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:<port> -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For client code, a temporary Vitest config (no setup file) and test, run with `VITE_API_URL` set and a `fetch` wrapper that keeps the cookie, works well; delete both afterwards.

## Verification status

2026-12-11, uncommitted on top of `7af7bf4`:
- `client/`: `tsc`, `lint` and `vite build` **pass**. The last run of the affected tests had 890, with 1 failure (the "Average Score" text), fixed since. The full suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations have run on the local `handbook` database. Migration 010 stops a retried save from creating a duplicate test: one test per student per start time (user).
