# /teach: handbook

Project context: [.claude/contexts/recap.md](../contexts/recap.md) and
[project-overview.md](../contexts/project-overview.md). All paths below are
under `client/src/`.

## Covered

Walked through before 2026-12-07, before /teach existed (2 check questions per
file; scores not recorded):

- [x] Home page: `HomePageHero` + `HeroFlashcard`, `HomePageMission`,
      `FeatureIntro`/`Eyebrow`/`CheckList`, `HomePageStudy` +
      `LeitnerScalePreview`, `HomePageTest` + `useLoopingCountdown`,
      `HomePageDashboard` + `ReportCardPreview`, `HomePageResources`,
      `HomePageCTA`.
- [x] Resources page: `data/resources.ts`, `ResourceSection`, `ResourceCard`,
      `page/Resources.tsx`.

## Plan

Full walkthrough of the Study feature (`features/study/`), agreed order:

- [x] `types.ts` + `data/mockStudyData.ts`, 2026-12-07: 1/5 correct,
      3 half right, 1 "don't know" (hint given, user moved on)
- [x] `page/Study.tsx`, 2026-12-07: 1 correct, 1 half right. User: don't
      fix its issues; the planned router change covers them
- [x] `components/SubjectSidebar.tsx` + `components/SetCard.tsx`,
      2026-12-07: 2 half right
- [x] `page/StudySessionPage.tsx`, 2026-12-07: 1 correct, 1 half right
      (part of Q1 was ambiguous and not counted)
- [x] `hooks/useStudySession.ts`, 2026-12-07: 1 half right, 1 skipped
      (user hasn't learned testing yet)
- [x] `leitner/leitner.ts`, 2026-12-07: part 1 1 not quite, 1 half right;
      part 2 1 correct, 1 not quite
- [x] `grades.ts`, 2026-12-07: questions skipped; user had issues 1–2
      implemented instead (see Notes)
- [x] `components/StudyCard.tsx`, 2026-12-07: 1 correct, 1 half right
- [x] `components/GradePanel.tsx` + `hooks/useGradeShortcuts.ts`,
      2026-12-07: 2 half right
- [x] `components/SessionStats.tsx`, 2026-12-07: 1 correct, 1 half right
- [x] `components/SessionSummary.tsx`, 2026-12-07: part 1 1 not quite,
      1 half right; part 2 2 half right. **Study plan complete.**

Skip: routing, auth, guards, `HomePage.tsx`, `index.css` basics (the user set
those up).

## Notes

- Study tests were updated to the current wording on 2026-12-07 (all 479
  pass). When covering `Study.tsx` / `StudySessionPage.tsx`, it's still worth
  showing what those tests check. Two of them (the "Review These Next" and
  "Create an account" absence checks) had been passing vacuously because of
  the stale wording: a good lesson on `queryBy` + `not.toBeInTheDocument()`.
- Open issues and decisions for this project live in the recap; read it
  before suggesting changes.
- 2026-12-07: user proposed adding a parent reference (`subjectId`) to
  `FlashcardSet`. Recommended deferring to the API phase (sets will carry
  `subject_id` from the table then); user hasn't decided.
- `countCards` test in `mockStudyData.test.ts` is tautological (expected
  value reuses the function's own reduce). Not fixed; good `exercise` task.
- 2026-12-07: user asked for **2 check questions per step** (instead of 4–5)
  to finish the Study walkthrough faster. Applies to this walkthrough.
- **To-do after the Study walkthrough (user decided 2026-12-07):** nested
  resource URLs: `/study/:subjectId` (replaces `StudyLocationState` router
  state) and `/study/:subjectId/:setId`. An unknown set, or a set from a
  different subject, throws a 404 to the (not yet built) centralized error
  handler, which renders "not found" with a link back to subjects. No
  hardcoded redirects. Candidate for `exercise` mode.
- **To-do after the Study walkthrough (user decided 2026-12-07): set
  overview page**, built together with the nested-URL change.
  - URLs: overview at `/study/:subjectId/:setId`, session at
    `/study/:subjectId/:setId/session` (resource-based; Back from a session
    returns to the overview).
  - Content: title, description, question count, question list (students
    browse it), "Start studying" button.
  - Guests: only a sample of the **first 3 cards**, blurred behind a sign-up
    prompt, so little real data is on the page. (Guests can still see every
    card by studying; the blur is a sign-up nudge. With a backend, the API
    sends guests only the sample.)
  - Entry points: sidebar set links and the Browse button go to the
    overview; SetCard's Study button goes straight to the session.
- **To-do (user asked 2026-12-07): make the turn-keyed reveal robust.** In
  `StudySessionPage.tsx`, `shownTurn`/`seenTurn` rely on turns not repeating;
  restart resets turns to 0, so `handleRestart` clears them by hand. The
  routing change does not fix this (it's inside one session). Recommended
  fix: a `run` counter bumped on restart and used in `StudySession`'s key
  (`${set.id}-${run}`), so restart remounts with fresh state and
  `handleRestart` no longer clears by hand. Decide when we get there.
- **To-do (user asked 2026-12-07):** in `useStudySession.ts`, refactor the
  duplicated `startSession(cards.map((c) => c.id), Math.random)` (initializer
  and `restart`) into a `newSession()` helper. (The restart-counter key idea
  above would remove `restart`'s copy entirely; decide together.)
- **To-do (user asked 2026-12-07):** add hook tests for `useStudySession`
  (e.g. `endedAt` set on the final answer, `restart` resets everything).
  The user wants to learn testing after this project, so Claude writes
  these, or they become a later exercise.
- **Check questions:** the user hasn't learned testing yet. Don't ask
  "write a test" questions in this walkthrough.
- 2026-12-07: added a comment in `useStudySession.ts` that `startedAt`
  starting at mount is intended (user approved).
- 2026-12-07, for Phase 3: the user thinks of a mastered card as "box 4"
  (out of the draw, no weight). In code a mastered card keeps its old box;
  decide what to save per user when boxes are persisted.
- 2026-12-07, `leitner.ts` decisions: keep `answers: session.turn` as is
  (it already uses `turn`); keep the "improved" definition (last grade >
  first grade); maybe explain it in the summary later, no change now.
  `progress.boxes` (aggregate count) is unused: revisit in Phase 3. Per-card
  boxes for signed-in users come from `session.cards[].box`, not from it.
- 2026-12-07, `grades.ts` changed (user asked): options are now a
  `Record<Grade, GradeOption>` (`GRADES`, not exported); `GRADE_OPTIONS =
  Object.values(GRADES)` keeps the array for importers; `gradeOption` looks
  up by key. Grade 2 uses new tokens `orange-tint` (#251c15) / `orange-edge`
  (#693611) in `index.css`, computed from the old `orange-200/10` and `/50`
  over `surface-100`, so the look should be unchanged (not checked in a
  browser). Remaining: `value` duplicates the key. Not done: moving
  grades.ts to a shared folder (issue 3).
- 2026-12-07, `StudyCard.tsx` changed (user asked): `useId` → `questionId`
  on the question `<p>`; the article uses `aria-labelledby={questionId}`
  (was `aria-label="Flashcard"`); the Reveal button has
  `aria-describedby={questionId}` so a new card's question is read when
  focus lands there. The user removed two stale comments themselves (the
  autoFocus comment in StudyCard, the key comment in StudySessionPage).
  Not tested with a real screen reader.
- 2026-12-07, `GradePanel.tsx` changed (user asked): no `aria-label` on the
  grade buttons; the name comes from visible text, so phones get "Grade 1:
  Don't Know" and larger screens "Grade 1: I don't understand this Returns
  for review soonest" (Label in Name). Badge = `aria-hidden` number + sr-only
  "Grade N:"; `{" "}` between parts so the name has spaces (jsdom joined
  them without). Heading id from `useId`. Not checked in a browser or
  screen reader.
- 2026-12-07, more changes (user asked): StudyCard's Reveal button has a
  green ring on hover and keyboard focus, and keeps it while the answer is
  shown (`outline-transparent` ↔ `outline-green-0`, same pattern as
  HeroFlashcard). SessionStats: "N of N card(s) remaining" pluralized via
  `cards()`, heading id from `useId`; Prettier also removed the stray
  `{" "}` in its `<ul>` and a double space. Not checked in a browser.
- 2026-12-07, `SessionSummary.tsx` changed (user asked): Report Card bar
  widths use the exact share (`exactShare`); text still rounds (`share`),
  so the bar always fills. All four headings' ids (`SessionSummary`,
  `GradeMix`, `Insights`, `ReviewCards`) now come from `useId`.
- 2026-12-07, final changes (user asked):
  - New `components/ui/buttonStyles.ts`: `buttonClass(variant, className)`
    with variants primary / secondary / reveal; each variant owns its size
    so classes don't conflict. `ButtonLink` reads from it; so do
    SessionSummary's "Study This Set Again" `<button>` (old `restartClass`
    deleted), StudyCard's and HeroFlashcard's Reveal buttons. Resources'
    pill buttons and the grade buttons keep their own styles (different
    look).
  - SessionSummary footer: "Choose Another Set" → "Return to {subject}",
    passing `StudyLocationState` like the back link (new `subject` prop from
    `StudySession`). Becomes `/study/:subjectId` with the URL plan. Test
    renamed accordingly.
  - "Cards Improved" hint → "Last grade higher than the first".
  - Review text reads `MAX_ANSWERS` ("You used all 3 tries…").
  - Still open from SessionSummary: `REVIEW_COLUMNS` comment says
    justify-between but code uses `sm:justify-evenly`; `byTry` hardcodes 3
    tiles.
