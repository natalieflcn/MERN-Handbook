# Session Recap

_Last updated: 2026-12-07_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 frontend against mock data. This session finished the walkthrough to-do list (nested Study URLs, set overview page, `newSession()`, restart-by-remount) and built the **first pass of Test Mode** (picker → setup → test → results). Everything is committed in `2302374` (the user commits themselves). **But HEAD is broken**: see the first open item. Next: fix that, then whatever the user picks: Test Mode follow-ups, hook tests for `useStudySession` (#5, still open), or the Dashboard (Phase 3, reads `testHistory`).

## Code architecture (as built)

All paths under `client/src/`.

**Routing** (`createBrowserRouter`, data router):
- `router/AppRouter.tsx`: `"/"` → `RootLayout` → one pathless route with `errorElement: <RouteError />` and `HydrateFallback: Spinner`, then `PublicRoutes` + `StudentRoutes`.
- `router/notFound.ts`: loaders `throw notFound({ message, back: { to, label } })`, which wraps `data(details, { status: 404 })`.
- `router/RouteError.tsx`: `useRouteError` + `isRouteErrorResponse`; a 404 shows the loader's message and back link, anything else a generic message and a link home. Has a `contained` prop (meant for in-layout use). See open items.
- `features/study/studyRoute.tsx` (used by `PublicRoutes` under `DenyRole admin`) and `features/test/testRoute.tsx` (used by `StudentRoutes` under `RequireRole student`) have the same shape:
  `path` → pathless `<SubjectLayout basePath>` → pathless `{ errorElement: <RouteError contained />, HydrateFallback: Spinner }` → `:subjectId?` (picker) and `:subjectId/:setId` (Study overview / Test setup). The `.../session` route sits outside the layout (no sidebar), so its 404s go to the app-wide `RouteError`.
- Tests import these same route objects: `renderRoutes([studyRoute])`.
- The `*` catch-all in `PublicRoutes` still renders its own `<div>404</div>` (not unified).

**Loaders:** `features/study/page/loaders.ts` exports `contentLoaders(basePath)`, returning `{ subjectLoader, setLoader }`, plus the types `SubjectData`/`SetData`. Pages call `useLoaderData<SetData>()`. A set under the wrong subject is a 404. `features/test/loaders.ts` adds `testSessionLoader` (the set plus `timerSeconds` from `?timer=`, via `parseTimerSeconds`).

**Shared Study pieces:**
- `SubjectLayout` (`features/study/page/`): sidebar plus a content column keyed by `pathname` (scroll resets per page). It checks the URL ids itself, so it never highlights something that doesn't exist: an unknown subject highlights nothing; an unknown set highlights only its subject.
- `SubjectSidebar`: subject names are links (`aria-current` "page", or "true" when one of its sets is open). Set links go to `${basePath}/:subjectId/:setId`. The selected subject auto-expands via state adjusted during render (`openedFor`), not an effect.
- `StudyCard` has a `meta` slot (Study passes `TryHistory`, Test passes `QuestionTimer`). `GradePanel` has `showEffects` (false in Test). `formatDuration.ts` is shared.

**Study:**
- `Study.tsx`: the picker. `SetCard` has a linked title, **Browse** (to the overview, for everyone) and **Study** (straight to the session).
- `SetOverview.tsx`: "← Back to {subject}", the title with **Start Studying** beside it, description, count, then `QuestionBank`.
  - Students see every card; the QUESTION label is green.
  - Guests get `GuestPreview`: the first `GUEST_PREVIEW_COUNT = 3` cards, `inert` and `blur-sm`, inside an `overflow-hidden` box with the sign-up panel centred.
  - On lg screens the guest page is `lg:h-full` and the box is `flex-1 lg:min-h-80`. **Why `h-full`:** `flex-1` is `flex: 1 1 0%`, and the 0% basis only resolves against a parent with a definite height. With only `min-h-full`, the box grew to fit every card, which was the bug the user caught.
- `StudySessionPage.tsx`: the back link goes to the overview. The `run` counter in the key (`${set.id}-${run}`) restarts by remounting. `useStudySession` no longer has `restart()`; `newSession(cards)` is its state initializer.

**Test** (`features/test/`):
- `testSession.ts` (pure, no React):
  - `shuffle` (Fisher–Yates with an `rng` parameter), `startTest`, `currentIndex`/`currentCardId`.
  - `recordResponse(state, index, grade, timedOut)` **ignores a stale index**, so a late timer can't double-advance. `timeOut` grades 1 and sets `timedOut`.
  - `getResults` (average, counts, needsWork 1–2, strong 3–4, timedOut), `TIMER_PRESETS` [30, 60, 90], 10–300s validation, `parseTimerSeconds`.
- `hooks/useQuestionTimer.ts`: deadline-based (`deadline − now`). A 250ms display tick plus a `setTimeout` at the deadline; `useEffectEvent` for `onExpire`. Both timers are cleared on pause or unmount. One instance per question (the question component is keyed by index); a pause is permanent.
- `hooks/useTestSession.ts`: state plus an `onFinish` callback, called from an event handler (no effect, so no double save in StrictMode).
- `data/testHistory.ts`: in-memory `TestSessionRecord` with `TestResponseRecord` (question/answer copies), 2 seeded tests, `saveTestSession`, `getTestHistory` (newest first).
- Pages:
  - `TestPicker`.
  - `TestSetup`: radio pills (sr-only inputs, `has-checked:` styles), a custom number field that selects Custom when typed in, error text with `aria-invalid` and focus.
  - `TestSessionPage`: `TestRun` keyed `${set.id}-${timerSeconds}-${run}` for retakes; `TestQuestion` keyed per question; a persistent sr-only live region announces time-outs.
  - `TestResults`: focuses its heading; stats, grade counts, `<details>` review lists, Retake / Study This Set / Choose Another Set.

**Other:**
- Auth moved to `features/auth/` (`AuthContext.ts`, `AuthProvider.tsx`, `useAuth.ts`, `homePath.ts`, flat).
- `components/ui/Spinner.tsx`: a green ring that spins only with motion allowed, with "Loading…" text; `animate-fade-in-late` (in `index.css`) keeps it invisible for 400ms.

**Tests:** `test/renderWithProviders.tsx` `renderRoutes` uses `createMemoryRouter` and is **async**: it waits for `router.state.initialized`, wraps routes under `RouteError`, and tests use `await renderRoutes(...)` and `findBy*` after navigating. Test Mode page tests use `vi.useFakeTimers({ shouldAdvanceTime: true })` plus `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`. **Why:** plain fake timers hang every `userEvent` call, because Testing Library's `asyncWrapper` waits on a `setTimeout(0)` and only advances Jest's fake timers, not Vitest's.

## Decisions and their reasons

- **Nested resource URLs plus loaders, not router state:** linkable and refresh-safe; pages only ever see valid data. Errors go to a central handler, never redirects.
- **404s render inside the sidebar layout** (user's request), with highlighting limited to ids that exist.
- **Set overview:** guests get 3 blurred cards and can't scroll the preview; the prompt is centred in the space under the header (not on the cards). The `lg:min-h-80` minimum stays, so very short screens scroll a little rather than cut off the prompt (user chose this). The "Questions" heading is `sr-only` (not in the mockup).
- **Mockup** `docs/mockups/revisions/Browse_Questions.png`: Start Studying to the right of the title.
- **Spinner fades in late:** the mock loaders are instant, so an immediate spinner would flash.
- **Restart and retake by changing the key** (`run` counter), not by resetting state by hand.
- **Test Mode choices (user):**
  - The timer pauses on reveal (permanently; hiding the answer doesn't restart it).
  - Timer options: 30/60/90 or custom 10–300s. **Untimed was not wanted.** (Claude's proposed 15s preset and untimed option were dropped.)
  - In-memory store with seeded tests (localStorage rejected).
  - Core flow first; per-subject stats on the picker wait for the Dashboard.
- **Timer in the URL** (`?timer=`), so a refresh keeps it; an invalid value falls back to 30.
- Earlier decisions still stand (history.md): `grades.ts` is the one source for grade wording and colors; dark-only theme; never show boxes; "retired" wording; Resources menu stays a plain list; `/teach` uses 2 check questions per step.

## Open items

1. **HEAD (`2302374`) fails `tsc`, the build and 4 tests.**
   - The user edited `router/RouteError.tsx` before committing: title case "Not Found" / "Something Went Wrong", the back link moved above the heading, and the wrapper is now `flex flex-col gap-5` with **no `page-container`**.
   - Effects:
     - (a) `contained` is unused → TS6133, so `npm run build` fails.
     - (b) 4 tests expect the heading "Not found": in `Study.test.tsx` (×2), `StudySessionPage.test.tsx`, `TestPages.test.tsx`.
     - (c) Root-level error pages (a session-URL 404, crashes) now have no page padding.
   - **Likely fix:** restore `contained ? "" : "page-container py-10"` around the new layout and update the 4 tests to "Not Found". Ask the user first, since these were their own edits.
2. Hook tests for `useStudySession` (#5): `endedAt` set on the final answer. Restart is now a remount, so test the hook without it. The user hasn't learned testing yet; Claude writes these, or they become a `/teach` exercise.
3. **Test Mode follow-ups, not requested:**
   - Leaving mid-test discards it with no confirmation (`useBlocker`).
   - Test imports heavily from `features/study/` (cards, grades, sidebar, layout); a shared content folder would also fix the `grades.ts` leftover.
   - No hook test for `useTestSession` (its pieces are tested).
   - Results "Review answers" is the needsWork/strong `<details>` lists.
4. **Not checked in a browser or screen reader:** the overview and guest preview, the spinner, in-layout 404s, and all of Test Mode (pill radios, timer bar, results).
5. Asked and not answered: should "ANSWER" in the question bank be green like "QUESTION"?
6. `/refresh` skill cost: Claude proposed four changes (sonnet model, batched reads, lighter checks, combined archive step); the user hasn't answered.
7. Shimmer keyframe tilt changes mid-sweep (−20° → −30°); not answered.
8. **Small leftovers:**
   - The `REVIEW_COLUMNS` comment doesn't match the code.
   - `byTry` hardcodes 3 tiles.
   - The `countCards` test is tautological.
   - `grades.ts` stores each grade twice, and sits in `features/study/` though shared.
   - `progress.boxes` is unused.
   - The `*` catch-all isn't using `RouteError`.
   - `Study.tsx` uses a hardcoded `id="subject-heading"` (convention: `useId`).
9. Older: `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; README `UserCardProgress` description stale; Phase 3 starting boxes for authenticated study (from `testHistory`) still to define.

## Working with this user

- Claude writes code; the user approves each decision and reads code in small slices (also in Claude memory). For explicit change requests, just do them. Show each change and explain afterwards. For a big feature, propose first and ask the real decisions (AskUserQuestion worked well for Test Mode).
- When the user asks for a walkthrough, they want it in flow order (URL → route → loader → layout → page → components → tests), with ties to their weak spots: closures/effects, focus management, tracing exact values.
- They edit files constantly, including just before committing. Re-read before editing; treat their changes as intended, but point out breakage plainly (as with RouteError).
- They test visually and send screenshots. Claude should say plainly that it hasn't checked in a browser; layout bugs pass jsdom tests.
- "Center" means centred in the visible space the user means, not in the element; ask, or read their mockups, when the space is ambiguous.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`). Run Prettier only on files Claude rewrote or that were formatted before. Test files aren't Prettier-formatted.
- They commit themselves. Commit message style: one past-tense paragraph, no subject line, kept short when asked for "small".

## Verification status

At the time of writing (2026-12-07, HEAD `2302374`, clean tree):
- `npx tsc -p .`: **fails** (RouteError.tsx:12, `contained` unused).
- `npm run lint`: passes.
- `npm run build`: **fails** (same tsc error).
- `npm test`: **4 failed, 509 passed** ("Not found" → "Not Found").

All four passed (513 tests) before the user's RouteError edit.
