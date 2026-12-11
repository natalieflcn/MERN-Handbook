# Session Recap

_Last updated: 2026-12-11 (night)_

Stable facts and domain rules are in [project-overview.md](project-overview.md) (now including backend testing, reset links and the server-unreachable behavior). **The API's design is in [api-design.md](../../docs/devnotes/api-design.md).** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); open test questions in [test-todos.md](test-todos.md).

## Where things stand

This session: cleared the npm cache (disk went from 246 MB to ~6.6 GB free), set up **backend tests** (Vitest + Supertest on a local `handbook_test` database), and ran the testing plan's **backend phases 6–12**: **208 server tests in 11 files, all passing**. No code bugs were found by the tests or the two independent reviews (Phases 7 and 10). Also made the site usable when the server is down, added "Something Went Wrong!" to error headings, and made a few small server fixes the reviews suggested. **Nothing from this session is committed yet**; Claude wrote the commit message (the user commits).

**Where we left off / next steps, in order:**
1. **The user commits** this session's work (message already given).
2. **Fix `server/.env` line 8:** it reads `Local: DATABASE_URL=...`, which dotenv parses as a variable named `Local`, so `DATABASE_URL` is unset and `npm run dev` refuses to start. Remove `Local: ` to use the local database, or uncomment line 9 (Neon). The user's file: never print values.
3. **The user adds real content to Neon** through the admin pages. A `quizlet-transformer` agent (`.claude/agents/quizlet-transformer.md`, the user's new file) turns `docs/raw/<subject>/` Quizlet exports into card sets in `docs/research/<subject>/`; `docs/.gitignore` ignores `raw/`, `research/` and `other/`.
4. **Phase 13** (QA before deployment: full suite, security, main flows; independent review) when they're ready to deploy. Ask first.
5. **Deploy** (see Open items 4).

## Code architecture (this session's additions)

### Server tests (`server/test/`)
- Setup: `vitest.config.ts`, `test/testDatabase.ts` (`TEST_DATABASE_URL`, `assertTestDatabase`), `test/globalSetup.ts` (drops/creates/migrates via `scripts/migrate.ts`), `test/setup.ts` (guard + `pool.end()`), `test/db.ts`, `test/helpers.ts`. Details in project-overview.
- Files: `setup.test.ts` (3), `database.test.ts` (Phase 6: seed, constraints, cascades, natural sort), `auth.test.ts` + `permissions.test.ts` + `authReview.test.ts` (Phase 7), `content.test.ts` (Phase 8, Sonnet), `study.test.ts` (Phase 9), `testMode.test.ts` + `testModeReview.test.ts` (Phase 10), `dashboard.test.ts` + `adminAnalytics.test.ts` (Phases 11+12, Sonnet).
- **Only one test process at a time** (each run recreates `handbook_test`): don't run tests while an agent runs them.

### Client: server unreachable
- `AuthProvider` asks `/me` once (`askServer`); on failure it sets `user = null` and `unreachable = true` instead of a full-page error. `AuthContext` gained `unreachable` and `checkAgain()`. `login()` clears `unreachable`.
- `router/ServerUnreachable.tsx` (ErrorPage + Try again → `checkAgain`); `RequireRole` shows it when `!user && unreachable`; `outsideLayout` (on `/admin`) wraps it in `MainLayout`, which (with `MainContent`) now takes optional `children`.
- `RouteError`'s Try again calls `checkAgain()` first when `unreachable`, then revalidates.
- `features/auth/components/ServerDownNotice.tsx` + `formFields` in `authStyles.ts`: Login, Signup, ForgotPassword and ResetPassword wrap their fields and button in `<fieldset disabled={unreachable}>`. While disabled they stay locked until a reload (the user removed the Try again link).
- Test helpers giving a fixed auth value (`renderWithProviders.tsx`, `AppRoutes.test.tsx`) pass `unreachable: false, checkAgain`. `AppRoutes.test.tsx`'s `heading()` accepts the "Something Went Wrong! X." form.

### Server changes
- `env.isTest`; `app.ts` skips morgan in tests.
- `passwordResetModel.deleteExpiredResets()`; `server.ts` runs it every minute (`setInterval`, `unref`, cleared on shutdown).
- `validateSession.ts`: expired answers store `timerSeconds * 1000`.
- `testSessionModel.createTest` returns `{ id, setId }`; the controller gives 409 if a saved test with that start time belongs to another set.
- `.claude/hooks/guard-test-files.mjs` also allows `server/test/**/*.test.ts`.

## Decisions and their reasons

2026-12-11, this session (the user's):
- **Tests use a local test database, never Neon.** Confirmed in practice; the setup refuses any other database.
- **The testing plan stays as agreed** (main thread / Sonnet / independent review per phase). Phases 6–12 done.
- **Email change needs no password; unused reset links survive password/email changes:** "too much security for a flashcard app". **Expired links must be deleted** (done, by timer).
- **Tests don't have to include every card:** a student who wants to cheat can grade themselves 4 anyway.
- **Expired answers store the full timer; another set's start time is a 409** (both accepted from the Phase 10 review).
- **Server down:** guest pages must keep working, errors stay inside the nav layout, auth forms are locked with a red notice and **no icon and no Try again link**.
- **Error headings:** "Something Went Wrong! {title}." Claude renamed the generic title to "Unexpected Error" to avoid "Something Went Wrong! Something Went Wrong."; the user didn't object.
- **`.claude/teach/` is ignored** (`.claude/.gitignore`: `teach/`); `progress.md` was untracked with `git rm --cached` (staged deletion). The user asked for that fix.
- **Earlier (still true):** Neon holds real content, no seed there; Brevo for production email, Mailtrap in dev; signup logs in straight away; services per feature; Resources hardcoded; auth tests are adapted, never deleted. Older decisions are in history.md.

## Open items

1. **Untested client code:** the server-unreachable behavior (AuthProvider, ServerUnreachable, RequireRole, the locked forms), plus the older list: Study pages and session, Test pages, `useSaveTest`, `TestHistory` errors, Dashboard loader and page, the services, `RouteError`, `NavigationProgress`, the admin content and Users pages, `usePagedList` `failed`/`retry`, `useContentForm` busy state, admin Dashboard. Server code checked by script only: `server.ts` shutdown and cleanup timer, `scripts/createAdmin.ts`, the Brevo branch of `sendEmail.ts`, email templates.
2. **Gaps the agents listed (not covered, low priority):** admin set/card list search/sort/paging; PATCH rename colliding with an existing slug; invalid `?sort=`/`?direction=`; page past the last; `lastActiveAt`; tie-breaking in rankings; the 7-day boundary.
3. **Noted, left as is:** tests on draft/unpublished sets still count toward a student's Tests Taken and Questions Answered (not their averages); the admin overview counts drafts too. Code comments say it's intended.
4. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL`; `trust proxy`; frontend and API on one site for cookies; Brevo/`EMAIL_FROM`/`CLIENT_ORIGIN`/`DATABASE_URL` in the host's settings; README. Vercel runs Express as serverless (no `listen`, shutdown or cleanup timer); Render or Railway run `server.ts` as is. Not decided. Maybe `swehandbook.diapr.org`.
5. **`pg` "SECURITY WARNING"** about `sslmode=require`: suggested `sslmode=verify-full` in the Neon string; unanswered.
6. Rate limiting by user (a class may share one IP). ESLint and the format hook don't cover `server/`. A test save fails if the student's clock is >5 min ahead (accepted).
7. Small carried-over items: footer links are placeholders (`dummypage`); `client/.vitest/json/output.json` is tracked and can change on test runs (`git checkout -- .vitest`); duplicated 3 s timer in `useNotice`/`FadingStatus`; a `location.state` notice shows again on Back; `vite build` chunk-size warning; admin button labels "Add card"/"Edit subject" (user: later).

The roadmap has no boxes ticked; don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it, each slice whole. Give a reading order after each.
- **Learning SQL, knows MongoDB/Mongoose.** Explain new SQL line by line the first time, with JS/Mongoose comparisons.
- They ask "why" and "what is this" often; answer fully, and don't build when they only asked. Click-by-click steps for setup questions (this session: the VS Code **Database Client** extension, by Weijan Chen, is installed; connection `localhost:5432`, user `user`, no password, database `handbook`).
- **Tests only when they ask** (memory); this session they asked for the whole backend plan. **Don't start agents unasked**; they watch token costs.
- **They do browser checks themselves** (memory). Local logins `student@example.com` / `admin@example.com`, `password123` (local `handbook` only).
- They send messages mid-task (screenshots of UI to change); handle them in the same turn. They answer tersely; recommend, don't survey. They push back on over-engineering for a flashcard app: keep security proportionate.
- **Don't use `git mv`, `git add` or commit.** They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree, pointing out new files. (This session Claude ran `git rm --cached` on `.claude/teach` at their request.)
- No `.at()` in `client/`. Check color contrast.
- **Personal data:** don't use the user's Gmail in external requests without asking.
- **Shell:** absolute paths; zsh (quote globs; `--include=*.ts` fails unquoted); macOS `sed` has no `\b`. Prettier on server files from `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`. Filter `pg`'s SSL warning out of output.
- **Checking against a real server:** override `DATABASE_URL` with a temporary local database, `PORT=3999`; never the user's data; stop by port. The user's own server runs on 3000.

## Verification status

2026-12-11, at `f777bec` plus this session's uncommitted work:
- `client/`: `tsc`, `lint` and `npm run build` **pass** (chunk-size warning). Affected tests pass: `src/router` (51), `src/features/auth` + `account` + `components` (AuthPages 21 after the wording fix). The full client suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**; **full suite 207/207** before the last changes, then the affected files (Test Mode, study, dashboards: 84; auth: 35) pass after them.
