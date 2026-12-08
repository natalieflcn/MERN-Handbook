# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode scoring) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 frontend against mock data. This session revised Test Mode from the user's mockups (`docs/mockups/revisions/Test-1.png` to `Test-4.png`), made student study sessions start from test grades, and fixed `RouteError`. Test Mode and starting boxes are committed in `9b676dc`; the `RouteError` fix and its 4 test updates are **uncommitted** (the user commits themselves). **Study Mode is done for guests and students** (user confirmed). **Next: auth pages (login, signup, forgot password, reset password) and the Dashboard.** Still owed: hook tests for `useStudySession` (open item 1).

## Code architecture (as built)

All paths under `client/src/`.

**Routing** (`createBrowserRouter`, data router):
- `router/AppRouter.tsx`: `"/"` → `RootLayout` → one pathless route with `errorElement: <RouteError />` and `HydrateFallback: Spinner`, then `PublicRoutes` + `StudentRoutes`. `/admin` has no errorElement.
- `router/notFound.ts`: loaders `throw notFound({ message, back: { to, label } })` (wraps `data(details, { status: 404 })`).
- `router/RouteError.tsx`: back link above an `h1` "Not Found" / "Something Went Wrong" (user's layout). Wrapper is `flex flex-col gap-5` plus `page-container py-10` unless `contained` (in-layout use).
- `features/study/studyRoute.tsx` (under `DenyRole admin`) and `features/test/testRoute.tsx` (under `RequireRole student`) share a shape: `path` → pathless `<SubjectLayout basePath>` → pathless `{ errorElement: <RouteError contained />, HydrateFallback: Spinner }` → `:subjectId?` and `:subjectId/:setId`. The `.../session` route sits outside the layout, so its 404s use the app-wide `RouteError`. Tests import these route objects: `renderRoutes([testRoute])`.
- Unknown subject/set ids under `/study` and `/test` already 404 via the loaders. URLs that match no route (e.g. `/test/a/b/c/d`) fall to `PublicRoutes`' `*`, which is still a bare `<div>404: page not found</div>` (see open item 2).

**Loaders:** `features/study/page/loaders.ts` `contentLoaders(basePath)` → `{ subjectLoader, setLoader }`. `features/test/loaders.ts`: `testSetupLoader` (set + `trackRecord`, re-runs on every visit so a new attempt shows) and `testSessionLoader` (set + `timerSeconds` from `?timer=`).

**Study** (`features/study/`):
- `SubjectLayout`, `SubjectSidebar`, `StudyCard` (`meta` slot), `GradePanel` (`showEffects`), `formatDuration.ts` are shared with Test.
- `Study.tsx`: picker. Students see "Your latest test on that set sets the pace…" plus "Haven't tested this set yet? Every card starts at the same pace."; guests see the original paragraph and "Studying as a guest…".
- `SetOverview.tsx` + `QuestionBank`: students see every Q&A (this **is** browse); guests get 3 blurred `inert` cards behind a sign-up panel (`lg:h-full` + `flex-1 lg:min-h-80`; see history for why).
- `leitner/startingBoxes.ts`: `startingBoxes(tests)` (tests newest first) → each card's latest grade as a box, 4 capped to 3; untested cards omitted (Box 1).
- `StudySessionPage.tsx`: `StudySession` reads `getTestHistory()` filtered by set once in a `useState` initializer (students only; guests `{}`), passes it to `useStudySession(cards, startingBoxes)` → `newSession` → `startSession(ids, rng, boxes)`. Restart remounts via `${set.id}-${run}` key, so it re-reads.

**Test** (`features/test/`):
- `testSession.ts` (pure): `TestResponse { cardId, grade, expired, clockMs }`. `recordResponse(state, index, grade, clockMs)` and `expire(state, index, clockMs)` share `addResponse`, which ignores a stale index. `GRADE_PERCENT`, `EXPIRED_PERCENT`, `responsePercent`, `testScore` (rounded mean), `totalClockMs`. `getResults` → `total, score, average, counts, needsWork, strong, expired, clockMs, averageClockMs`.
- `trackRecord.ts`: `getTrackRecord(history, setId)` → `{ attempts, lastTakenAt, latest, average, best, lowest, fastestMs, slowestMs }` or null; `latestScore(history, setId)`.
- `data/testHistory.ts`: in-memory, newest first. `seed()` takes grades with `0` = expired; Variables & Scope (`SUBJECTS[0].sets[0]`) has 3 seeded attempts (36%, 56%, 76%), React's first set 1; other sets none (empty-state demo).
- `hooks/useQuestionTimer.ts` (deadline-based), `hooks/useTestSession.ts` (`grade(i, grade, clockMs)`, `expire(i, clockMs)`; `onFinish` from event handlers).
- `TestSetup.tsx`: 3 rules, preset pills + custom number field (no Custom pill; typing selects it and greens the field, a preset clears it, empty → 30s; label "Custom · 10–300s"). Grid with `TrackRecordPanel` beside the form from `xl` (stretches to the form's height), below it otherwise.
- `components/TrackRecordPanel.tsx`: heading "Track Record" + `ScoringInfo`; latest-score donut, Average/Best/Lowest bars, "Time on the Clock" Fastest/Slowest Test tiles. No attempts → blurred `inert` SAMPLE stats under a gradient with a "No attempts yet" green-tint box.
- `components/ScoringInfo.tsx`: ⓘ button ("How are Tests Scored?", takes `className`) opening a native `<dialog>` via `showModal()`; backdrop click and Close button call `close()` (no `form method="dialog"`: jsdom can't submit it).
- `TestSessionPage.tsx`: back link "Back to {set.title}". `TestRun` keeps `previousScore` (`latestScore` read in a `useState` initializer before saving; retake remounts and re-reads). `TestQuestion` stores `shownAt` and sets `clockMs` on first reveal. `TestProgress`: segmented bar (green answered, red expired, `bg-dark-0` current), "N answered / N expired", and the notice "Time ran out, so Question N expired." top right with `animate-fade-out-late` (3s, `index.css`), `aria-hidden` (the persistent sr-only live region announces it).
- `components/QuestionTimer.tsx`: paused → `bg-green-0` bar and `FiPause` icon; sr-only "Timer paused at".
- `components/TestResults.tsx`: score donut with centred "Test Score" + ⓘ (`-mr-[7px]` cancels the button's empty space), `ScoreChange` (First attempt / Same as last attempt / ±N points vs. last attempt), tiles Average Grade, Expired, Time on the Clock, Avg. Time Per Question. Review groups "Needs Review" / "Strengths" with "**N questions** (graded 1 or 2)"; summary rows `hover:bg-surface-300`; all `<details>` share one `name` (from `useId`) so only one opens at a time.

**Shared UI:** `components/ui/scoreTone.ts` (the one source of score colors, user-approved 6 bands: 90+ green-100, 80+ green-0, 70+ yellow-100, 60+ orange-100, 40+ red-0, <40 red-100; edges at the all-one-grade scores; `bar`/`stroke`/`text`; red-100 text only at 19px bold). Tokens added: `yellow-100 #f2c94c`, `red-50 #e84e4e` (small-text red, expired counts), `ScoreBar.tsx`, `ScoreDonut.tsx` (`size` md/lg), used by Test and the home `ReportCardPreview`.

**Auth:** `features/auth/AuthProvider.tsx` starts with `user = null`; `login()` sets the hand-edited `currentUser` (`MOCK_USERS.student`). So **every full page load logs you out**, and `RequireRole` redirects to `/login` (with `state.from`). `pages/Login.tsx` doesn't use `from` yet.

**Tests:** `renderRoutes` (async, `createMemoryRouter`, fixed auth value). Test Mode page tests use `vi.useFakeTimers({ shouldAdvanceTime: true })` + `userEvent.setup({ advanceTimers })`. `test/setup.ts` adds stand-ins for `HTMLDialogElement.showModal`/`close` (jsdom lacks them). jsdom doesn't implement exclusive `<details name>`, so that's tested by checking the shared attribute.

## Decisions and their reasons

- **Expired question = grade 1 + `expired: true`, earns 0%** (user chose 0% over the 40% floor). Not stored as 0: grades stay 1–4 for grade lookups, Study starting boxes and a future DB `CHECK`.
- **Score scale 100/80/60/40** (user's), mean of per-question percentages, rounded.
- **Times are "time on the clock"** (timer time before reveal), not start-to-finish (rejected: rewards skimming answers). "Time taken" became "Time on the Clock".
- **ⓘ beside every score** (Track Record header and results), not on the subject page.
- **Extra results stat: change vs. last attempt** (user picked only this; "New best" badge, questions-improved, vs-average were not chosen).
- **Code says `expired`, not `timedOut`**, to match the UI.
- **One open review answer at a time via native `<details name>`**, no React state.
- **Browse = the set overview's question list** (user). The roadmap's flip-through browse (answer reveal, prev/next, card position, shuffled/sequential) won't be built.
- **Student study copy** (user's wording, Study page only): sooner/later describes draw timing; never claim strong cards get fewer tries (every card gets up to 3 answers).
- **Track record and previous score read the in-memory store**: setup via loader; session via `useState` initializer (a retake doesn't re-run the loader).
- Earlier decisions still stand (history.md): nested URLs + loaders, 404s inside the sidebar layout, restart/retake by key, timer in `?timer=`, `grades.ts` the one source for grade wording/colors, dark-only theme, never show boxes, "retired" wording, in-memory test store (localStorage rejected).

## Open items

1. **To do: hook tests for `useStudySession`**: `endedAt` set on the final answer, and that passed `startingBoxes` are used. Restart is a remount, so test without it. Claude writes these, or they become a `/teach` exercise.
2. **Deferred by the user (2026-12-08): address 404 not-found handling later.** Catch-all 404s not unified. Claude proposed `notFoundLoader(back)` in `notFound.ts`, a `*` route inside the Study/Test sidebar boundaries ("Back to all subjects"), `PublicRoutes` `*` throwing to `RouteError`, and `SubjectLayout` highlighting nothing when `params["*"]` is set (Admin's `*` left alone: no errorElement there). The user interrupted that edit (couldn't test because auth resets on refresh); not decided. Don't apply without asking.
3. **Auth resets on every page load** (see Auth above). The user will test auth once the backend starts, so leave mock auth as is. Login also doesn't return to `state.from`.
4. Resolved: Average Grade tile stays as is (user: users shouldn't let questions expire). NaN in Fastest/Slowest Test was stale HMR data, fixed by a hard reload. User approved the Test Mode layout.
5. Done: **leaving mid-test asks first.** `features/test/hooks/useLeaveWarning.ts(when, message)`: `beforeunload` (reload, close tab, typed URL; browser's own wording) plus `useBlocker` + `window.confirm(message)` for every in-app navigation (Back to {set}, navbar incl. Logout, footer, browser Back/Forward). On until results show. Tests spy on `window.confirm`.
5b. Done: **Test History table** on the setup page (`components/TestHistory.tsx`, `xl:col-span-2` under form + Track Record). `getAttempts(history, setId)` in `trackRecord.ts` → rows (date+time, score, change vs. previous, expired "N of M", time on the clock). User chose those extra columns (not timer setting) and time-on-the-clock. "View Results" opens a native `<dialog>` per row: questions only, **no answers** (user: an overview of what they struggled with), grouped Expired → 1 → 2 → 3 → 4, empty groups omitted. Revised from `docs/mockups/revisions/test/test-history.png` + `test-results.png`: muted time under the date (`formatTakenAt.ts`, en-US), "TIME" column, score colored by `scoreTone().text` at 19px bold (red-100 is 3.7:1, so large text only), "N Total Attempts / Showing a – b". Dialog title "December 5<sup>th</sup>, 2026 at 11:14 AM"; each group header = keyword chip + grade description, count on the right; grade badge beside each question. **Pagination (user's design): page NOT in the URL.** Loader sends page 1 (`getAttemptPage`, `ATTEMPTS_PER_PAGE = 10`); buttons carry `data-page`, and clicking calls mock `data/attemptsApi.ts` `fetchAttemptPage(setId, page)` (async, 150ms); a request counter drops stale responses. Seed now has 12 attempts on Variables & Scope (two pages). Sidebar already stays put on lg (content column scrolls on its own).
6. Test Mode follow-ups, not requested: Test imports heavily from `features/study/` (a shared content folder would also house `grades.ts`); no hook test for `useTestSession`.
7. **Not checked in a browser:** most of this session's Test Mode UI (Track Record layout and empty state, dialog, segmented bar, fade, results layout), full-page 404 padding, student Study copy.
8. Small: `GradeCounts` has `"question "` with a trailing space (user's; does nothing, browsers drop it).
9. Older, unanswered: `/refresh` cost changes (sonnet model, batched reads, lighter checks, combined archive); shimmer tilt −20° → −30°.
10. Older leftovers: `REVIEW_COLUMNS` comment mismatch; `byTry` hardcodes 3 tiles; tautological `countCards` test; `grades.ts` stores each grade twice; `progress.boxes` unused; `Study.tsx` hardcoded `id="subject-heading"` (use `useId`); `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; README `UserCardProgress` description stale.

## Working with this user

- Claude writes code; the user approves each decision and reads code in small slices (also in Claude memory). For explicit change requests, just do them. Show each change and explain afterwards. For a big feature, propose first and ask the real decisions (AskUserQuestion worked well for Test Mode).
- They send mockups and say "improve them if you can": state design changes up front, then build.
- Walkthroughs go in flow order (URL → route → loader → layout → page → components → tests), tied to their weak spots: closures/effects, focus management, tracing exact values.
- They edit files constantly, often mid-turn (wording, title case, labels). Re-read before editing; treat changes as intended; when their edits break tests, update the tests to their wording and say so.
- They test visually and send screenshots. Say plainly what hasn't been checked in a browser.
- "Center" means centred in the visible space they mean (e.g. a label plus its icon centred as a group, not the text alone). Ask or read the mockup when ambiguous.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`). Prettier only on files Claude rewrote or that were formatted before; test files aren't formatted.
- They commit themselves. Commit message: one past-tense paragraph, no subject line.

## Verification status

At the time of writing (2026-12-08, HEAD `9b676dc`, uncommitted `RouteError.tsx` + 3 test files):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes.
- `npm test`: passes (530 tests, 10 files).
