# Project Overview

SWE Handbook (formerly "MERN Handbook") is a flashcard-based interview prep platform. It has three roles (guest, authenticated user, admin) and two learning modes: Leitner study sessions and separate self-graded tests.

Source-of-truth specs: [README.md](../../README.md) (features, data entities) and [docs/devnotes/roadmap.md](../../docs/devnotes/roadmap.md) (phased plan, behavioral rules). Read the roadmap phase before implementing a feature, and don't build features from later phases early.

## Stack

- **API calls:** each feature has a `services/` folder (e.g. `features/study/services/studyService.ts`) whose methods components and loaders call; only `src/services/apiClient.ts` calls `fetch` (user, 2026-12-11). The API's address is `VITE_API_URL` in `client/.env`.
- **Frontend:** React 19 + TypeScript 6.0, Vite, React Router v7 (import from `react-router`, not `react-router-dom`), Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config` file).
- **Backend:** Node 22 + Express 5 + TypeScript 6 in `server/`, REST under `/api/v1`, ESM. Imports name the `.ts` file (`"./app.ts"`); `tsc` rewrites them to `.js`. The agreed routes, response format, status codes and tables are in [docs/devnotes/api-design.md](../../docs/devnotes/api-design.md).
- **Database:** PostgreSQL with **raw SQL via `pg`, no ORM**. Since 2026-12-11 `DATABASE_URL` in `server/.env` points to **Neon** (Postgres 18, database `neondb`, pooled host, `sslmode=require`), which holds the real content; the local Postgres.app database (Postgres 19, port 5432, `handbook`, no password, user `user`) keeps the seed data and is a `# Local: DATABASE_URL=` comment line to switch back. Writing SQL by hand (joins, CTEs, aggregates, transactions) is an explicit learning goal. Always use parameterized queries.
- **Testing:** Vitest + React Testing Library (jsdom), configured in `client/vite.config.js` with setup in `client/src/test/`.

## Current state

- **The frontend (Phases 1–4) is finished** (2026-12-10); **the backend API is finished** (2026-12-10: every route in api-design.md, in `server/`), and **every page is connected to it** (2026-12-11; no mock data is left, and Resources stays hardcoded). `client/` has routing (data router with loaders, one error-page design, `components/ui/ErrorPage.tsx`, behind `RouteError` (thrown errors), `NotFoundPage` (unmatched URLs) and `UnauthorizedPage` ("Access Denied")), role-based layouts and guards, auth (`features/auth/`), a styled guest **Home page**, a data-driven **Resources page**, **Study** (`features/study/`: `/study` (intro + every subject, nothing active in the sidebar), `/study/:subjectSlug`, set overview `/study/:subjectSlug/:setSlug`, Leitner session `.../session`; rules in `leitner/leitner.ts`; **complete for guests and students**) and **Test Mode** (`features/test/`, students only: `/test` (intro, the test rules and every subject), `/test/:subjectSlug`, setup `/test/:subjectSlug/:setSlug` with a Track Record panel and a paginated Test History table, test `.../session?timer=N`; rules in `testSession.ts`, API calls in `services/testService.ts`, saving in `hooks/useSaveTest.ts`; **complete**) and the **Dashboard** (`features/dashboard/`, students only, `/dashboard`; **complete**: scores come from the API (`server/utils/dashboard.ts`), calendars and streaks from `activity.ts`, `loader.ts`, panels in `components/` built from the mockups in `docs/mockups/revisions/dashboard/`). **Auth pages** (`features/auth/pages/`: `/login`, `/signup`, `/forgot-password`, `/reset-password?token=…`) and **Account Settings** (`features/account/`, `/account` for students, `/admin/account` for admins) are **complete** and use the real API. **Phase 4 (admin) is complete:** **content management** is built (`features/admin/content/`, `/admin/content/...`, nav item "Subjects") and uses the real API (`services/contentService.ts`). The **admin Dashboard** (`features/admin/dashboard/`, `/admin/dashboard`) and **Users** (`features/admin/users/`, `/admin/users` list and `/admin/users/:userId` profiles) are built and use the real API (`users/services/userService.ts`, `dashboard/services/adminDashboardService.ts`).
- Short definitions use `components/ui/InfoTooltip.tsx` (ⓘ, hover/focus, Esc); longer explanations use a native `<dialog>` like `ScoringInfo`.
- Shared UI looks: button styles come from `client/src/components/ui/buttonStyles.ts` (`buttonClass(variant)`: primary / secondary / reveal / danger / neutral; `smallButton` for compact outlined row and page buttons), used by `ButtonLink` and by plain `<button>`s; grade wording and colors from `features/study/grades.ts`; **score (percentage) colors only from `client/src/components/ui/scoreTone.ts`** (donuts, bars, table numbers, and the Dashboard). Use `useId` for `aria-labelledby`/`aria-describedby` ids, not hardcoded strings.
- **Pagination** everywhere uses `components/ui/Pagination.tsx` (Previous, page numbers, Next; `data-page` on each button; page never in the URL). Admin lists fetch pages through `features/admin/content/usePagedList.ts` (`usePagedList(initial, fetchPage(page))`; a list's search and sort reach it through `fetchPage`).
- **Forms:** auth and Account Settings use `useAuthForm`; the admin content forms use **React Hook Form** (`react-hook-form`) through `features/admin/content/useContentForm.ts`. The user chose to leave the auth forms on `useAuthForm`.
- **Card content pipeline (2026-12-12):** raw Quizlet exports go in `docs/raw/<slug>/` (one file per Quizlet set, first line `// Title`, cards as `Question? - Answer`); the `quizlet-transformer` agent (`.claude/agents/quizlet-transformer.md`, one agent per subject) writes `docs/research/<slug>/NN-<set>.md` (`# Set:`, `Description:`, `Q:`/`A:` lines, answers one line) plus `_subject.md` (log of corrections, additions, merges, cuts) and sometimes `_belongs-elsewhere.md`. Both folders are git-ignored. Site limits: set name 60, description 200, question 300, answer 1000 characters, at most 30 cards a set. The user adds the finished cards to Neon through the admin pages. Subject slugs in use: `javascript`, `react`, `nodejs`, `express`, `mongodb`, `database-concepts`, `web-fundamentals`, `developer-tools`, `data-structures-and-algorithms`, `html`, `css` (and empty `postgresql`, `typescript`).
- Development is **frontend-first**: Phases 1–5 build the UI against mock data and TypeScript interfaces, then Phase 6+ adds the Express/Postgres backend. Keep mock data separate from components so it can be swapped for API calls later.

## Commands

Backend commands run from `server/` (Postgres.app must be open):

```bash
npm run dev       # http://localhost:3000, restarts on save
npm run build     # tsc to dist/
npm run migrate   # run new files in migrations/
npm run seed      # fill an EMPTY database; refuses otherwise, and in production
npm run create-admin  # ask for name, email, hidden password; add one admin (works in production: node dist/scripts/createAdmin.js)
npm test          # Vitest + Supertest on the local handbook_test database (~65 s for all)
```

- **Backend tests** (`server/test/`, since 2026-12-11): `vitest.config.ts` overrides `DATABASE_URL` (local `handbook_test`), `JWT_SECRET`, `NODE_ENV=test` and blanks Mailtrap; `test/globalSetup.ts` drops, recreates and migrates `handbook_test` on every run; `test/testDatabase.ts` refuses any other database. Files run one at a time, so **never run two test processes at once** (e.g. an agent and the main thread): each run recreates the database. Helpers: `test/db.ts` `resetDatabase()` (beforeEach), `test/helpers.ts` (`createUser`, `cookieFor(userId, madeSecondsAgo)` signs a login cookie directly, `loggedIn(role)`, `publishedSet(cards)`). Tests needing emails `vi.mock("../utils/sendEmail.ts")`. `env.isTest` skips morgan's request log.

- `psql` isn't on Claude's PATH: use `/Applications/Postgres.app/Contents/Versions/latest/bin/psql -h localhost -d handbook`.
- Seeded logins (local `handbook` database only, never Neon): `admin@example.com` and `student@example.com`, password `password123`.
- ESLint and the formatting hook don't cover `server/` yet: run `../client/node_modules/.bin/prettier --write <files>` by hand.

All frontend commands run from `client/`:

```bash
npm run dev       # Vite dev server
npm run build     # tsc type-check, then vite build
npm run lint      # eslint .
npm run preview   # serve the production build
npm test          # run all tests once (Vitest)
```

- `npm test` runs every test once; `npm run test:watch` re-runs on save. Tests sit next to the code they cover (`*.test.ts(x)`).
- **Tests are written only when the user asks** (user, 2026-12-10: the agent runs cost too many tokens and slowed the work). Otherwise Claude runs `tsc`, lint and the most affected existing tests, and lists what's untested in the recap. When asked, the main thread writes and runs them; the `test-writer` agent (Sonnet) is for large batches and the `test-runner` agent (Opus) for independent reviews. Only new or edited test files are run unless the user asks for the full suite. See `.claude/CLAUDE.md` and [testing-plan.md](testing-plan.md).
  - A hook (`.claude/hooks/guard-test-files.mjs`, given `writer` or `runner`) lets them write only `client/src/**/*.test.ts(x)` and `server/test/**/*.test.ts` (and, for the runner, the to-do file). Fix reported code bugs only with the user's approval, and don't change their tests to make them pass.
- A PostToolUse hook (`.claude/hooks/format-and-lint.mjs`, in `.claude/settings.json`) runs Prettier and `eslint --fix` on every file Claude writes or edits under `client/`. Prettier is now a devDependency with `client/.prettierrc.json`.
- Tests never reach the real API: `src/test/setup.ts` makes `fetch` fail.
- Test helpers in `src/test/`: `renderRoutes` (in-memory router + a fixed guest/student auth value, so tests pick the user themselves) and `seededRandom`/`fixedRandom` (repeatable draws; Leitner functions take `rng` as a parameter for this).
- Test files are type-checked by `tsc`, so the ES2020 target applies to them too (no `.at()`).
- TypeScript is pinned to `~6.0` because `typescript-eslint` doesn't support TS 7 yet. Don't upgrade TypeScript until a `typescript-eslint` release allows it.
- ESLint lints only `**/*.{ts,tsx}` (with `typescript-eslint` recommended rules).
- `tsconfig.json` is strict with `noUnusedLocals`/`noUnusedParameters`, so unused code fails `npm run build`.

## Domain rules (easy to get wrong)

- **Content hierarchy:** Subject → FlashcardSet → Flashcard. Subjects and sets have a status: `draft` (new content starts here; admins only) or `published` (students and guests). Guests and students only see published content. **No `archived` status** (user's decision, 2026-12-08: no use for it, and it would need backend handling); unpublishing sets content back to `draft`.
- **Ids and slugs:** subjects and sets have a fixed `id` (what other data, e.g. test history, points at) and a `slug` (the URL segment, made from the name). Renaming changes the slug, and therefore the URL, but never the id; it changes the slug only when the new name slugs differently (case-only edits keep the URL). A set's slug is unique only within its subject. `new` and `edit` are reserved slugs. Old URLs simply 404 after a rename (user's decision: no redirects). The database generates ids (`BIGINT GENERATED ALWAYS AS IDENTITY`). Cards have only an id.
- **Deleting** a subject deletes its sets and cards; deleting a set deletes its cards. Always behind a confirmation dialog; permanent.
- **Admin lists are paginated, 10 per page** (`CONTENT_PAGE_SIZE`): subjects, a subject's sets, a set's cards.
- **List search and sort** (admin 2026-12-09, students 2026-12-10): a toolbar (`components/ui/ListToolbar.tsx`: `SearchBox`, then a "Sort: …" menu) sits above the admin Subjects list and a subject's Sets list, and on the student lists (`/study` and `/test` subjects; each subject's sets in Study and Test).
  - **Search** matches anywhere in the name, ignoring case, 300 ms after typing stops. Each list searches only itself: the Sets search stays within its subject, and descriptions aren't searched.
  - **Sort:** Name A–Z (default) / Name Z–A, then Most / Fewest sets (subjects) or cards (admin sets) / questions (student sets). Ties on a count are always broken by name A–Z. Student lists used to show data order; they now start A–Z too (user).
  - **Name order is natural** (user): letters alphabetical ignoring case, numbers in names by value ("Week 2" before "Week 10"): `localeCompare` with `numeric: true` in `sortRows`. The backend does this with the `natural_sort` ICU collation on the name columns (migration 002).
  - Search and sort **live in the URL** (`?q=&sort=&dir=`, defaults left out; `hooks/useListQuery.ts` on `hooks/useUrlOptions.ts`, which the Users page also uses), and each change **replaces** the history entry, like Users (user, 2026-12-10, reversing the earlier "page state" choice). Back from an item returns to the same list; links without `?q=` (nav, sidebar, "Back to …") start fresh. A lone `?dir=desc` means Name Z–A; `?sort=sets` means Most sets. The page number never goes in the URL. Filtering happens before sorting, and sorting before paging, so counts and page buttons describe the matches.
  - Admin: the loaders read the URL and fetch page 1; the table is keyed by `location.search`, so a new search starts from page 1. Students: filtering and sorting happen in the browser over the loaded subjects (`features/study/listQuery.ts`). The student sets pages show a "Sets" heading but hide the "N sets" count (it's in the subject header; still announced to screen readers).
- **Wording: subjects and sets both have a "Name"** in every label, error and sort menu (user, after trying "Title"). The code says `name` too (2026-12-10): `FlashcardSet.name`, and `setName` where a set is named inside another row.
- **A set holds at most 30 cards** (`MAX_CARDS_PER_SET` in `features/content/types.ts`; raised from 25 on 2026-12-08). This keeps Leitner sessions a manageable length. The "deal a hand of ~7 cards" idea was rejected in favor of this cap; the whole set is in the draw from the start.
- **Self-assessment scale 1–4** is shared by Study Mode and Test Mode (1 = don't understand, 2 = understand but not memorized, 3 = memorized but needs better terminology, 4 = mastered). UI wording lives in `features/study/grades.ts`; full descriptions are first person ("I don't understand this"), which the user chose over the mockups' "Don't understand this".

### Study Mode (Leitner, never scored)

- Two parts: **browse** (flip through a set's cards freely, no grading) and a **Leitner study session**.
- **Browse is authenticated-only**, as an incentive to sign up. A set's overview page shows students its full question bank; guests see only the first 3 cards, blurred, behind a sign-up prompt (a nudge, not access control: the API's `/cards` sends guests only those 3, but a study session uses `/cards/study`, which sends everyone the whole set). Don't build guest browse (previous/next, card position, sequential/shuffled order).
- The session shows progress: cards remaining, plus cards already removed (mastered vs. retired at the answer limit). The UI says "retired" for cards that hit the limit.
- **Never show boxes in the UI** (no "Box 1" chips or per-box counts). Boxes are internal to the draw; users only see their tries ("Try 2 of 3") and the grades they gave each try this session.
- Leitner state belongs to **one study session**. Nothing carries over between sessions, and Study Mode **never writes test scores** or feeds assessment statistics. The backend only supplies starting grades; the session itself runs on the client.
- **Study activity is recorded, grades are not:** when a student finishes a session (last card answered), a `StudySessionRecord` (set, start/end time, card count) is saved for the dashboard's study calendar. Guests' and abandoned sessions aren't recorded.
- A card's box is its latest grade (1–3). The box sets **how soon** a card comes back, not **whether** it does: every card that isn't mastered is shown again until it reaches the answer limit below.
  - Grade 4: **mastered**. The card is removed from the session immediately.
- Starting boxes:
  - Guests: every card starts in Box 1.
  - Authenticated users: each card starts at the grade from its **most recent test**, with a 4 capped to Box 3 so mastered concepts are still reviewed once. Untested cards start in Box 1.
- **Choosing the next card:** after every answer, the next card is drawn at random from the cards still in the session, **weighted by box**: Box 1 counts 3 times, Box 2 twice, Box 3 once. The chance a card is drawn next is its weight divided by the total weight of the remaining cards, so a Box 1 card is drawn 3 times as often as a Box 3 card. (Example: weights 3, 2, 1, 1 give 3/7, 2/7, 1/7, 1/7.)
- **No back-to-back repeats:** the card just answered is left out of the next draw, unless it is the only card left.
- Don't describe the boxes with percentages such as "75% chance". The weights are relative draw rates, not probabilities of a card coming back.
- Each card gets at most **3 answers, including its first showing**. After its third answer it is removed and never considered again, mastered or not.
- The session **ends when no cards remain**, i.e., every card is either mastered or has been answered 3 times.

### Test Mode (scored, independent of Leitner)

- Authenticated only. User picks a subject and set; **every card in the set is shuffled and appears exactly once**.
- One question at a time, with a per-question timer that restarts on each question: presets 30s (default) / 60s / 90s or a custom whole number of seconds, 10–300. No untimed option. The timer **pauses for good once the answer is first revealed** (it measures recall only).
- No grading before the answer is revealed, and no advancing before grading. When the timer runs out before the reveal, the question **expires**: it's recorded as grade 1 with `expired: true` (UI wording is "expired", not "timed out"), and the test moves on. Expired stays grade 1 rather than 0, because grades are 1–4 everywhere and Study's starting boxes need a real grade. Guard against the timer advancing more than one question at a time, and clean it up on leave/restart.
- **Score:** each question earns 4 = 100%, 3 = 80%, 2 = 60%, 1 = 40%, expired = 0%; a test's score is the mean, rounded to a whole percent (`testScore`). Explained in the ⓘ dialog (`ScoringInfo`) beside every score.
- **Time on the clock:** each response stores `clockMs`, how long its timer ran before the reveal (full timer if expired). Results and the Track Record use it, not wall-clock time, so reading answers and grading don't count.
- **Score colors** (`scoreTone`), six bands with edges at the all-one-grade scores: 90–100 saturated green, 80–89 light green, 70–79 yellow, 60–69 orange, 40–59 lighter red, 0–39 saturated red (only reachable with expired questions).
- **Leaving a test in progress asks first** (`useLeaveWarning`), for reloads/closing the tab and for in-app navigation.
- **Test history is paginated, 10 attempts per page.** The page number stays out of the URL: the loader sends page 1, and page buttons carry `data-page` and fetch other pages from the API (`testService.getAttempts`).
- **If saving a finished test fails** (user, 2026-12-11), the student stays on the results page with "Your test wasn't saved", the reason and **Try again**; leaving or retaking asks first until it's saved. An expired login (401) doesn't send them to `/login` there, because that would lose the test.
- **One test per student per start time** (user, 2026-12-11; migration 010): saving the same test again returns the saved one, so a retry can't duplicate it. The same start time on **another** set is a 409.
- **An expired answer always stores the full timer** as `clockMs` (server, `validateSession.ts`), whatever the browser sends.
- **The server doesn't require every card in a test** (user, 2026-12-11): a student could only cheat themselves, and they grade themselves anyway. Don't propose enforcing it.
- Saves `TestSession` + `TestResponse` (with question/answer snapshots) to the user's history. These scores are the user's only recorded progress. They drive the dashboard "report card" (averages, strongest/weakest subjects and concepts), admin analytics, and the starting boxes for authenticated study sessions.

### Dashboard (students only)

- **A set's score is its latest attempt** (not the all-time average), so improving takes a set out of Needs Review. A **subject's score** is the mean of its tested sets; untested sets don't count. Subjects with no tested set are left out.
- **Overall average** = mean of every tested set's score (each set counts once, not the mean of subject scores).
- **Questions Answered** = every answer ever graded in a test, retakes included. **Questions Mastered** = cards whose latest test grade is 4 (not expired). **Tests Taken** = number of tests.
- **Needs Review** = tested sets scoring **below 60%** (sets only, not subjects), lowest first. **Mastered Sets** = sets whose latest test is 100%. **Test History** (dashboard table) = every tested set, most recently tested first.
- Strongest/weakest subject; best/worst set per subject (no "worst" when only one is tested).
- **Two activity calendars** side by side (Study, Tests), **26 weeks** each, GitHub layout (week columns, Sun–Sat rows), local-time days. **Streak rule:** the current streak counts through today, or through yesterday if today has no activity yet; it breaks only after a full day without activity.

### Admin Dashboard

- **Content is counted in cards, not subjects or sets** (user: a subject or set doesn't matter until it holds cards). The Cards Created tile shows the logged-in admin's count ("By You") above the platform total ("In Total"); counts cover only cards that exist now, through `created_by` (user, 2026-12-10, reversing the earlier "deleted cards still count" rule; the mock API still counts deleted ones).
- Ranked tables show at most **10 rows** (`TOP_ROWS`), except Cards Created by Admins (every admin). "This week" = last 7 days (`ACTIVE_DAYS`).
- **Most Active** and **Popular Sets** rank by tests + finished study sessions together. **Struggling Sets** = lowest average (mean of each student's latest score on the set) among sets **at least 3 students** tested (`MIN_STUDENTS_FOR_STRUGGLING`). **Most Missed** = highest miss rate, where a miss is grade 1 or expired.
- Names link to Users profiles; sets and subjects link to their **admin** content pages (admins can't open Study pages).
- Platform calendars count every student's sessions, 2 per shade (`perLevel`), with the 26-week total bottom-left instead of streaks (`totalNoun`).
- No "Most Improved" table (user removed it).

### Admin Users

- `/admin/users` lists **Students** or **Admins** (a switch), 10 a page. Students: Name, Email, Average Score, Joined, View Profile. Admins: Name, Email, Cards Created, Joined, View Profile. Names and View Profile open `/admin/users/:userId`.
- **Search** matches anywhere in the name (case-insensitive), 300 ms after typing stops. **Sort** is one menu of 6 options: Newest/Oldest joined, Name A–Z/Z–A, Highest/Lowest score (students) or Most/Fewest cards (admins). Students with no tests sort last either way.
- Search, sort and list live in the URL (`?role=admins&q=&sort=&dir=`, defaults left out) but every change **replaces** the history entry (user): Back leaves Users, Back from a profile restores the list. The page number never goes in the URL.
- A student's average score, stats and test history come from their own (mock) history, worked out with the student Dashboard's rules. An admin's counts are the subjects, sets and cards they created that still exist; the **profile** shows all three (the admin Dashboard shows cards only).
- **No account suspension or status** (user, 2026-12-10), despite the roadmap's "account status" items. Deleting a student is the only control. **No role management or flashcard search either** (user, 2026-12-10): Create Admin Account covers new admins, and a set holds at most 30 cards.
- **Profiles** (`/admin/users/:userId`): the name is the title, under "Back to Users"; there is no line under it.
  - **Admins are read-only:** tiles for Subjects/Sets/Cards Created, then a Profile panel with Name, Email and Joined.
  - **Students:**
    - Four flat stats with vertical dividers: Last Active, Tests Taken, Questions Answered, Questions Mastered.
    - Test History: Taken, Set, Subject, Score; 10 a page.
    - Profile: name and email form, join date at the bottom.
    - Password: **the admin sets a new password directly**, with a new + confirm field and no current password (user, 2026-12-09; this replaced "send a reset link").
    - Delete Student: a dialog confirmed with the **admin's own** password, then Users shows "Deleted {name}.".
  - Error messages on an admin's forms about a student don't say "your" ("Enter a name.", "Confirm the password."; `validation.ts` `whose: "other"`).

### Page titles, error links and scrolling

- **Tab titles** are `SWE Handbook | <page>`: each route wraps its page in `router/Page.tsx`. Study and Test sidebar pages all say "Study" / "Test"; sessions say "Study Session" / "Test Session". `ErrorPage` sets its own, so only one title is on screen.
- **Error pages link home by role** (`router/useHomeLink.ts`): guests to `/`, students to `/dashboard`, admins to `/admin/dashboard`. It's a link, not an automatic redirect. A 404 thrown with `notFound()` keeps its own link. Unknown `/admin/*` URLs send guests to `/login` and students to `/unauthorized`.
- **Nav links stay highlighted on the pages under them**; Home only at `/`.
- **New pages start at the top and Back restores the scroll** (`ScrollRestoration` in `MainContent`). Search and sort changes don't scroll (`preventScrollReset` in `useUrlOptions`).

### Mock APIs (only the pages not connected yet)

- Mock reads (`mockUsersApi` lists and profiles, and the `contentApi` calls the admin Dashboard still makes) **never `delay()`**; only changes wait 400 ms (none in tests). A delay on reads made pages look frozen while loaders ran, with no loading state, and broke Back navigation. Connected pages show `NavigationProgress`, a green bar at the top, while they load.

### Accounts and auth

- **Signup only creates students.** Admin accounts are created only by another admin, in Account Settings → Create Admin Account (email, password, confirm). The new admin logs in with those and sets their name later (it starts as the part of the email before the @). The backend enforces this.
- Passwords: at least 8 characters for new ones (`MIN_PASSWORD_LENGTH`); a current password is only checked for being filled in. Every new-password form has a confirm field. Names up to 60 characters. Email check is deliberately loose. Rules live in `features/auth/validation.ts`.
- **Forgot password never reveals whether an email is registered** (same message either way).
- **Reset links** last 30 minutes and work once; a new request replaces the user's older link. Used links are deleted when used; expired ones by a timer in `server.ts` every minute (and on each reset request or failed attempt). Unused links are **not** deleted when the password or email changes (user: fine as is).
- **Changing your email needs no password** (user, reaffirmed 2026-12-11: "too much security for a flashcard app"). Don't raise it again.
- **If the server can't be reached on load** (2026-12-11), the app runs as a guest with `useAuth().unreachable`: Home and Resources work; pages that load data show RouteError's "Couldn't Load" inside the layout; `RequireRole` shows `ServerUnreachable` (in-page, Try again) instead of redirecting to /login; the four auth forms (login, signup, forgot, reset) are disabled in a `<fieldset>` with `ServerDownNotice` below (red, no icon, no Try again link: user). Error page headings read "Something Went Wrong! {title}." (`ErrorPage`); the generic page's title is "Unexpected Error".
- **Reset password needs `?token=` in the URL**; without one the page shows "Link invalid" and a link to request a new one.
- **Account Settings** is reached only from the button at the bottom of each Dashboard (no navbar link, user's decision). Sections: Profile (name + email in one form, no password needed to change the email: user's decision; join date at the bottom), Password (current + new + confirm), Create Admin Account (admins only), Delete Account (password confirmed in a native `<dialog>`, then `/logout`).
- After login, the user returns to the page `RequireRole` sent them from (`state.from`), else their home page. `GuestOnly` does this redirect; `Login` only calls `login()`.

### General

- Keep Leitner math, timer logic, and dashboard calculations in standalone functions/hooks, not in UI components.
- Admin authorization is enforced on the backend: `protect` then `restrictTo("admin")`, both in `server/controllers/authController.ts`.
- **Resources are hardcoded** (`features/guest/resources/data/resources.ts`), with no database table or API (user, 2026-12-11).
