# Session Recap

_Last updated: 2026-12-05_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands, testing) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md).

## Where things stand

Phase 1–2 frontend, against mock data. Done: guest **Home**, **Resources**, and now the guest **Study feature** (set picker + Leitner session + end-of-session summary), committed by the user as `11d2504`. The first test suite exists (Vitest + RTL, 479 tests, all passing). Uncommitted: only `.claude/` docs, README, roadmap and mockup PNGs. Still placeholders: `/login`, `/signup`, dashboards, `/test`, admin pages. `server/` is empty. Likely next: auth pages, or the Phase 3 authenticated Study (browse mode + starting boxes from test scores) / Test Mode. Ask the user.

## Code architecture (as built)

All paths under `client/src/`.

**Auth, routing, guards** (unchanged): mock auth in `auth/` (`AuthContext` with `user: User | null`, `AuthProvider` with a hand-edited `currentUser`, `useAuth` throws outside a provider, `homePathFor`). `router/AppRouter.tsx` → `RootLayout` picks Main/Student/Admin layout (each = NavBar + `MainContent` `<main className="flex-1">` + `Footer`, rendered as direct children of `#root`). Guards in `router/guards.tsx` (`RequireRole`, `DenyRole`, `GuestOnly`). `PublicRoutes.tsx`: under `DenyRole admin`: `study` → `Study`, `study/:setId` → `StudySessionPage`, `resources`.

**Styling (`index.css`)**: user palette + Claude tokens (`surface-*`, `line-*`, `muted-*`, `green/red/amber` tint/edge), fonts, animations (`animate-shimmer`, `pulse-glow`, `float`, `marquee-*`), `@utility page-container` (1120px). Added this session:
- `@utility scrollbar-subtle`: thin `line-300` scrollbar (standard + `::-webkit-scrollbar`); pair with right padding.
- `data-fit-screen`: from 1024px, `#root:has([data-fit-screen])` gets `height: 100svh` and `> main` becomes a shrinkable flex column, so that page fills the space between nav and footer and its panels scroll internally. Used **only by the set picker** (`Study.tsx`), which also needs `lg:min-h-0 lg:flex-1` on its root.

**Home (`features/guest/home/`) and Resources (`features/guest/resources/`)**: unchanged; see history.md for details (Hero flashcard demo, marquee Mission, `LeitnerScalePreview`, `TestPreview`, `ReportCardPreview`, CTA with shimmer; Resources is data-driven from `data/resources.ts` with a jump menu of `<button>`s + `useActiveSection`).

**Study feature (`features/study/`)**:
- `types.ts`: `Flashcard`, `FlashcardSet` (≤25 cards), `Subject` (nested sets). `data/mockStudyData.ts`: 4 subjects (JavaScript, React.js, Node.js, SQL), 7 sets, 32 cards; `countCards`, `findSet(setId) → { subject, set } | null`.
- `leitner/leitner.ts` (pure, no React; randomness passed in as `rng`): types `Grade 1–4`, `Box 1–3`, `CardProgress { cardId, box, status: active|mastered|retired, grades: Grade[] }`, `Session { cards, currentCardId, lastAnsweredId, turn }`; `MAX_ANSWERS = 3`, `BOX_WEIGHTS {1:3,2:2,3:1}`; `createSession(ids, startingBoxes?)`, `drawNextCard` (weighted "dart" over active cards, excluding `lastAnsweredId` unless it's the only one), `recordAnswer`, `startSession`, `answerAndAdvance`, `isFinished`, `getProgress` (total, remaining, mastered, retired, boxes, `answers`, `gradeCounts` per answer, `masteredOnTry {1,2,3}`), `getInsights` (`improved`: last grade > first).
- `hooks/useStudySession.ts`: `useState` session (not useReducer: the draw happens in handlers with `Math.random`, and a reducer would only receive the finished state); `startedAt`/`endedAt` via `Date.now()` in initializer/handlers → `durationMs`; `answer`, `restart`, `retiredCards`, `insights`.
- `hooks/useGradeShortcuts.ts`: keys 1–4 grade when enabled; ignores repeat, modifiers, and typing in fields (checks `target instanceof Element` first: fixed a crash when the target is `window`).
- `grades.ts`: `GRADE_OPTIONS` per grade: `label` (phones), `description` (full wording), `effect` ("Back soonest"…"Leaves the deck"), `outcome` (summary wording: "Didn't understand", "Couldn't recall reliably", "Needed sharper wording", "Explained it like an engineer"), color classes (`numberClass`, `fillClass`, `chipClass`, `hoverClass`); `gradeOption(grade)`.
- `page/Study.tsx` (`/study`, `data-fit-screen`): `SubjectSidebar` (fixed, list scrolls with `scrollbar-subtle pr-4`; subject button selects (selected = green text only, no bg) + separate caret button toggles `aria-expanded`/`hidden` set list; selected subject starts expanded; selecting also expands) and a scrolling content column with subject header and `SetCard`s (Study `ButtonLink` with `aria-label="Study {title}"`; guests also get a locked "Sign up to browse" link to `/signup`). Initial subject can come from router state `StudyLocationState { subjectId }` (no URL params).
- `page/StudySessionPage.tsx` (`/study/:setId`, **normal page scroll**, no internal scrolling): back link "Back to {Subject} sets" passes `state.subjectId`; `StudySession` keyed by set id. Reveal state lives here as `shownTurn`/`seenTurn` compared with `session.turn` (resets per card automatically; `handleRestart` clears them because turn numbers repeat after restart). In-progress grid (lg): `StudyCard` left spanning 2 rows (key = turn → autoFocus on Reveal); right: header, then a `contents lg:flex` wrapper with `SessionStats` (`order-last` on mobile) and `GradePanel`. Mobile order: title, card, grading, stats.
- `components/StudyCard.tsx`: "QUESTION" + `TryHistory` (Try N of 3 + 3 squares: past grades colored with sr-only "Try 1: graded 2, Shaky", dashed "now", faint "not yet"); question at top; answer under a divider when revealed; Reveal/Hide toggle.
- `components/GradePanel.tsx`: heading "Reveal the answer to grade" → "How well did you know it?", "Keys 1–4" hint (sm+); rows with full wording + effect (sm+), 2×2 one-word grid on phones.
- `components/SessionStats.tsx`: "x of y cards left", "N answers given", mastered/retired bar, legend "N cards mastered / N cards retired", note "A card is retired after 3 tries."
- `components/SessionSummary.tsx` (whole end-of-session layout; receives `header` and `stats` nodes): lg grid rows: "Session complete" (left, spans 2) | title, stats; then `GradeMix` | `Insights` in one row (equal height). "Session complete" tiles: "Mastered in 1 Try / 2 Tries / 3 Tries" with "N cards" (user set the labels and colors green-100 / green-0 / light-0). `GradeMix`: header "N answers", bar, single-column rows: dot, outcome + "N times"/"once", grade-colored line (`h-px flex-1 opacity-60`), "X% of answers". `Insights`: 3 divided columns: Time studied, Time per answer, Cards improved. `ReviewCards`: only if retired cards exist; first `REVIEW_LIMIT = 3`, "Showing 3 of N."; each card is `row-span-2 grid-rows-subgrid` so dividers align; `REVIEW_COLUMNS` fixed-share columns + `sm:justify-between` spread fewer cards to the row ends. `SummaryFooter`: guests get a 3fr/1fr grid: sign-up panel with shimmer (text left, "Create an Account" right) + stacked, centered "Study This Set Again" / "Choose Another Set"; students get just the two buttons in a row.

**Tests**: config in `vite.config.js` (`test: { environment: "jsdom", setupFiles: "./src/test/setup.ts" }`); `src/test/setup.ts` (jest-dom matchers, cleanup + `vi.restoreAllMocks`), `renderWithProviders.tsx` (`renderRoutes(routes, { user, route })`, `STUDENT`), `seededRandom.ts` (`seededRandom`, `fixedRandom`). Test files: `leitner.test.ts` (431, incl. 400 seeded full sessions), `StudySessionPage.test.tsx` (17, mocks `../data/mockStudyData` with a fixture: subjects Alpha + Fixture with sets `four` and `solo`, `Math.random` mocked to 0), `Study.test.tsx` (9, real data), `useGradeShortcuts.test.tsx`, `mockStudyData.test.ts`. A mutation check (REVIEW_LIMIT 4, no seen reset on restart) was caught by the tests.

## Decisions and their reasons

- **Browse is signed-in only** (incentive to sign up); guests go straight to a session. Roadmap Phase 2/3 and overview updated.
- **Set cap 25** instead of dealing a hand of ~7 (rejected). Known trade-off accepted: early in a big guest session a failed card competes with many unseen Box 1 cards.
- **Weighted draw = one card with a weight**, not copies; per-card percentages were rejected (they don't select one next card and the user's numbers were inverted).
- **Never show boxes**; users see tries and grades. "Retired" is the user-facing word ("out of tries" was rejected as confusing).
- **Rules in plain TS, React only via hooks** (testability, reuse for authenticated starting boxes).
- **Session page scrolls normally**; internal scrolling in card/right panels was removed because it felt awkward. Fixed-screen layout only on the set picker.
- **"Your grades" counts answers** ("N times", "% of answers"). A per-card "last grade" version was tried and reverted when the user moved to "times" wording; the user's longer draft wording was shortened (kept parallel to the 1–4 scale, leaves room for the line + %).
- **Summary removed**: "Tries to master" (vague), "Toughest card", mastered/retired tiles (duplicated in stats), carets on review cards (plain question/divider/answer instead).
- **Review row stays a grid** (not flex) so subgrid divider alignment survives; justify-between done with grid.
- Earlier decisions still stand: dark-only theme, grade colors 1 red / 2 orange / 3 light green / 4 green, "3×/2×/1×/0×" wording on landing page, no URL hashes/params for in-page navigation, TS pinned ~6.0, per-group 404s.

## Open items

- **No browser check by Claude** of the Study pages: fixed sidebar heights, equal panels, subgrid alignment, shimmer, phone widths, keyboard-only flow. jsdom tests can't see layout.
- Offered, unanswered: two review cards leave an empty middle third (could fill as halves); fade hint for scrollable areas.
- Older, still open: `LeitnerScalePreview` Mastered badge `bg-green-100 text-light-0` fails contrast (suggested `text-dark-200`); "accomodate" typo in `HomePageStudy.tsx`; shimmer comment in `index.css` says ~1.2s (actual ~0.8s with the 4s cycle); `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused.
- Older suggestions not acted on (don't push): folder naming inconsistencies (`features/auth/pages` vs `page`), two auth locations, optional typecheck script.
- Phase 3 groundwork: `createSession(ids, startingBoxes)` already accepts boxes; test grade 4 must be capped to Box 3 when building them. Definition to confirm with user: each card's most recent grade across all tests (Claude's recommendation) vs. only the latest test of that set.

## Working with this user

- Learning project: explain the "why" briefly; they ask conceptual questions (probability, why logic isn't in React).
- **They edit files constantly, including mid-task** (labels, colors, copy). Re-read before editing; treat their changes as intended. Point out problems (e.g. a `<p>` inside `<ul>`) and make minimal fixes.
- They iterate visually: send screenshots with red-pen markups and mockups in `docs/mockups/v2/`. Implement the markup, improve where sensible, and say when a literal request conflicts with an earlier one (offer the alternative that satisfies both).
- They send clarifications mid-turn; fold them in.
- They own product decisions; give a recommendation, then let them choose. When asked "what do you think", answer and usually implement the recommendation.
- Verify every change with `npx tsc -p .`, `npm run lint`, `npm run build`, and now `npm test`; say plainly that nothing was checked in a browser.
- They commit themselves; don't commit unless asked.

## Verification status

At the time of writing (2026-12-05, after commit `11d2504`): `npx tsc -p .` passes, `npm run lint` passes, `npm run build` passes, `npm test` passes (5 files, 479 tests). The earlier build break (unused `pic` import in `resources.ts`) is resolved.
