# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode scoring, score colors, pagination, **Dashboard rules**) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 frontend against mock data. Study and Test Mode are done and approved. **The student Dashboard is in progress** (nothing committed this session; HEAD still `36a3b9a`). The data layer is done and tested; `/dashboard` renders only a header plus a **temporary `<dl>` readout** of the loader data in `features/dashboard/page/Dashboard.tsx` (marked FIRST PASS), to be replaced panel by panel.

### ▶ Pick up here: dashboard UI slice 2

The user approved this slice order for the UI (built from the mockups `docs/mockups/revisions/dashboard/dashboard-part-2.png` = top of page, `dashboard-part-1.png` = bottom). Build one slice, explain it, pause for review:

1. ~~Data (scores.ts changes, seeds)~~ done.
2. **Next: shared pieces.** (a) An `InfoTooltip` ⓘ: small custom tooltip shown on **hover and keyboard focus**, `role="tooltip"` + `aria-describedby`, Esc to dismiss is a nice-to-have (user picked this over a native `title`). Text defines the section, e.g. Mastered Sets = "sets where every card was mastered on your latest test"; write one for Subject Overview, Needs Review, Mastered Sets, Test History. (b) A **fixed-height panel that scrolls inside** (`overflow-y-auto`, `scrollbar-subtle` exists), shared by the four tables; height must not change with content (user requirement), and it needs an empty-state message inside.
3. Summary tiles: Overall Average donut (`ScoreDonut`) with the **existing `ScoringInfo` ⓘ dialog**; stats list Tests Taken / Questions Answered / Questions Mastered; Strongest Subject and Weakest Subject cards ("—" when null).
4. Calendars: "Study Streak" and "Test Streak" in one row filling the container width on desktop, stacked below; month labels, Mon/Wed/Fri labels, Less→More legend, cells stretch to fill (26 weeks). Claude's addition (stated to user): current/longest streak in each header. Hover title per day ("2 tests · Dec 8, 2026"). Future days blank.
5. Tables, in page order: **Subject Overview** (Subject, Average donut, Best Set, Worst Set, Last Studied, Last Tested; header "N subjects"; **rows don't expand**: user dropped expanding subjects into sets), **Needs Review** (Subject, Set, Recent Score donut, Last Studied, Last Tested, Study + Test buttons), **Mastered Sets** (Subject, Set, Total Attempts, Last Studied, Last Tested), **Test History** (same columns as Needs Review). Headers say "N sets", **no pagination** ("Showing 1–10" from the mockup dropped: scroll only). Study button = secondary (grey) → `/study/:subjectId/:setId`; Test = primary (green) → `/test/:subjectId/:setId`. Dates via `formatTakenDate` / `formatTakenTime`, "Never" when null.
6. **Account Settings** button at the bottom right: **render it unwired** (no route, no handler; user will wire it later).

Then: loading/empty/error states (roadmap), replace `Dashboard.test.tsx`'s readout checks with real page tests, and check contrast for any new colors.

## Code architecture (as built)

All paths under `client/src/`.

**Routing** (`createBrowserRouter`, data router): `router/AppRouter.tsx`: `"/"` → `RootLayout` → pathless route with `errorElement: <RouteError />` and `HydrateFallback: Spinner`, then `PublicRoutes` + `StudentRoutes`. `router/StudentRoutes.tsx`: under `RequireRole student`: `{ path: "dashboard", loader: dashboardLoader, element: <Dashboard /> }` and `testRoute`. Study/Test routes, `SubjectLayout`, `notFound`/`RouteError`: unchanged (see history.md).

**Dashboard** (`features/dashboard/`, new):
- `scores.ts`: `getSubjectScores(subjects, tests, studySessions)` → `SubjectScore { subjectId, name, score, sets: SetScore[], best, weakest|null, lastTestedAt, lastStudiedAt|null }`; `SetScore { subjectId, subjectName, setId, title, score|null, attempts, mastered, lastTestedAt|null, lastStudiedAt|null }`; `TestedSet` = score and lastTestedAt non-null. `getOverview(subjectScores, tests)` → `{ average|null, testsTaken, questionsAnswered, questionsMastered, strongest, weakest }`. `getTestedSets` (newest tested first), `getNeedsReview` (< `NEEDS_REVIEW_BELOW` = 60, lowest first), `getMasteredSets` (score 100). `getRecentTests` was removed (not in mockup).
- `activity.ts`: `dayKey(ms)` (local YYYY-MM-DD), private `addDays` (date parts, DST-safe), `getActivityWeeks(timestamps, now, weeks = CALENDAR_WEEKS = 26)` → `ActivityDay { date, count, future }[][]` (week columns Sun–Sat, last week holds today), `getStreaks(timestamps, now)` → `{ current, longest }`. Tests pass in NY/London/Sydney/UTC.
- `loader.ts`: `dashboardLoader()` → `DashboardData { overview, study: Activity, tests: Activity, subjects, needsReview, masteredSets, testedSets }` (`Activity = { weeks, streaks }`). Stand-in for `GET /api/dashboard`.
- Tests: `scores.test.ts` (15), `activity.test.ts` (13), `page/Dashboard.test.tsx` (1, readout-based, temporary).

**Study** (`features/study/`): new `data/studyHistory.ts` (in-memory `StudySessionRecord { id, subjectId, setId, startedAt, endedAt, cardCount }`, 15 seeds: run days 1–4, run days 16–21, two sessions day 21; `getStudyHistory`, `saveStudySession`). `useStudySession(cards, startingBoxes, onFinish?)` calls `onFinish(startedAt, endedAt)` from the final answer (event handler, so Strict Mode can't double-save). `StudySessionPage` saves only when `user !== null`.

**Test** (`features/test/`):
- `trackRecord.ts`: `Attempt` **no longer has `responses`** (rows stay light like a real page response).
- `data/attemptsApi.ts`: `fetchAttemptPage(setId, page)` and new `fetchAttemptResponses(attemptId)` (stand-in for `GET /api/attempts/:id/responses`, throws on unknown id), both 150ms.
- `components/TestHistory.tsx`: `AttemptResults` keeps an empty `<dialog>` while closed; `openResults` calls `showModal`, sets `open`, fetches once (`requested` ref) and caches `responses`; `onClose` → `open=false`. Content is `ResultsContent` (title/summary from the row immediately; `<Spinner className="py-10" />` until responses arrive, invisible for 400ms by design so the 150ms mock never shows it). No error state.
- `data/testHistory.ts` seeds now 17: added Event Loop (days 2 = 100% and 12), Rendering day 5 (55%), Joins day 6 (35%). **Closures (`SUBJECTS[0].sets[1]`) must stay untested**: TestPages tests rely on it.

**Shared UI:** `components/ui/scoreTone.ts` (six bands), `ScoreDonut`, `ScoreBar`, `Spinner`, `buttonStyles.ts`; `features/test/components/ScoringInfo.tsx` (ⓘ + native dialog).

**Tests:** 600 tests, 16 files. `StudySessionPage.test.tsx` replaces content with a 2-subject fixture, so it **mocks both `studyHistory` and `testHistory`** (seeds index real subjects 0–3 and would crash or leak history into the fixture). Any new store seeded from `SUBJECTS` needs the same mock there.

## Decisions and their reasons

- **Two separate calendars (Study, Tests)** (user), rather than one combined calendar; 26 weeks each so both fit side by side; streak rule approved.
- **Study activity recorded without grades**: streaks measure practice; keeps the "Study never feeds scores" rule.
- **Set score = latest attempt** (user; rejected all-attempt average and last-3 average).
- **Overall average = mean of tested sets; Questions Answered = every answer ever graded** (user confirmed both).
- **Follow the dashboard mockup**: Subject Overview doesn't expand (user decided against expanding subjects into sets); Needs Review is sets only; Recent Tests dropped; scroll-only panels with fixed heights, no pagination; custom ⓘ tooltip; Account Settings unwired.
- **Results dialog fetches on open** (user), after Claude traced the TestPages timeouts: 10 closed dialogs kept 562 of the setup page's 928 elements in the DOM, and `getByRole` cost ~400–500ms per query under full-suite CPU load. Now 434 elements; the two slow tests take 1.3–2.5s instead of 2–3.4s (limit 5s). Rejected: raising the timeout (masks it). Scoping test queries with `within(form)` (7ms vs 487ms) is still available if they slow again.
- Earlier decisions still stand (history.md): pagination out of the URL; six score bands; red-50 for small expired text; expired = grade 1 scoring 0%; leave warning on all navigation; in-memory stores (localStorage rejected); dark-only; never show boxes.

## Open items

1. **Grade description wording (unanswered):** mockup "Don't understand this" vs `grades.ts` "I don't understand this".
2. **No error states** for pagination or the results dialog fetch; proposed "Couldn't load" + retry when the real API arrives.
3. **Deferred: 404 not-found unification** (proposal in history.md). Don't apply without asking.
4. **Auth** resets on page load; Login ignores `state.from`. Wait for backend.
5. To do: hook tests for `useStudySession` (`onFinish`, `endedAt`, starting boxes) and `useTestSession`.
6. **Not checked in a browser by Claude:** the dashboard readout, the results dialog's fetch-on-open, and the Test History table overall.
7. Small/older: `GradeCounts` `"question "` trailing space; shimmer tilt (unanswered); Test imports heavily from `features/study/`; `REVIEW_COLUMNS` comment mismatch; `byTry` hardcodes 3 tiles; tautological `countCards` test; `grades.ts` stores each grade twice; `progress.boxes` unused; `Study.tsx` hardcoded `id="subject-heading"`; `NavItem` can't style Login as a button; `assets/SWEHandbook.svg` unused; README `UserCardProgress` stale; footer icons link to placeholder `dummypage`; IDE suggests `min-w-140` for `min-w-[560px]` in TestHistory (cosmetic).

## Working with this user

- Claude writes code; the user approves each decision and reads code in small slices (also in Claude memory). Build one slice, explain it file by file in reading order, then pause. For explicit change requests, just do them. For a big feature, propose first and ask the real decisions with AskUserQuestion (worked well again this session).
- They send mockups (`docs/mockups/revisions/<area>/`) and say "improve them if you can": state design changes and defaults up front, then build.
- They often redirect with a better idea or answer with a free-text option (e.g. two calendars; Account Settings unwired): adopt it, note any caveat briefly.
- They edit files constantly. Re-read before editing; treat changes as intended; when their edits break tests, update the tests to their wording and say so (point out typos rather than fixing their copy).
- They test visually and send screenshots. Say plainly what hasn't been checked in a browser.
- When they ask "what's causing X", investigate with measurements (they liked the timing probe), report the cause with numbers, recommend a fix, and wait.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`). Full-suite runs occasionally time out under CPU load; rerun the file alone before blaming a change. Prettier only on files Claude rewrote or that were formatted before; test files aren't formatted. No `.at()` (ES2020). In fake-timer tests, `performance.now()`/`process.hrtime` are faked: use `vi.getRealSystemTime()` for real timings.
- Check text-color contrast (WCAG 4.5:1 small, 3:1 large) when adding colors.
- They commit themselves. Commit message: one past-tense paragraph, no subject line.

## Verification status

At the time of writing (2026-12-08, HEAD `36a3b9a`, uncommitted dashboard work + context files):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes.
- `npm test`: passes (600 tests, 16 files).
