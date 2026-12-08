# Project Overview

SWE Handbook (formerly "MERN Handbook") is a flashcard-based interview prep platform. It has three roles (guest, authenticated user, admin) and two learning modes: Leitner study sessions and separate self-graded tests.

Source-of-truth specs: [README.md](../../README.md) (features, data entities) and [docs/devnotes/roadmap.md](../../docs/devnotes/roadmap.md) (phased plan, behavioral rules). Read the roadmap phase before implementing a feature, and don't build features from later phases early.

## Stack

- **Frontend:** React 19 + TypeScript 6.0, Vite, React Router v7 (import from `react-router`, not `react-router-dom`), Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config` file).
- **Backend (planned):** Node + Express + TypeScript, REST.
- **Database (planned):** PostgreSQL with **raw SQL via `pg`, no ORM**. Writing SQL by hand (joins, CTEs, aggregates, transactions) is an explicit learning goal. Always use parameterized queries.
- **Testing:** Vitest + React Testing Library (jsdom), configured in `client/vite.config.js` with setup in `client/src/test/`.

## Current state

- Phases 1–3 in progress: `client/` has routing (data router with loaders, a shared `RouteError`), role-based layouts and guards, mock auth (`features/auth/`), a styled guest **Home page**, a data-driven **Resources page**, **Study** (`features/study/`: `/study`, `/study/:subjectId`, set overview `/study/:subjectId/:setId`, Leitner session `.../session`; rules in `leitner/leitner.ts`, mock content in `data/mockStudyData.ts`; **complete for guests and students**) and **Test Mode** (`features/test/`, students only: `/test`, `/test/:subjectId`, setup `/test/:subjectId/:setId` with a Track Record panel, test `.../session?timer=N`; rules in `testSession.ts`, track record in `trackRecord.ts`, history in `data/testHistory.ts`). Next up: auth pages (login, signup, forgot/reset password) and the Dashboard. Dashboard and admin pages are placeholder `<div>`s (see [recap.md](recap.md)). `server/` is empty.
- Shared UI looks: button styles come from `client/src/components/ui/buttonStyles.ts` (`buttonClass(variant)`: primary / secondary / reveal), used by `ButtonLink` and by plain `<button>`s; grade wording and colors from `features/study/grades.ts`. Use `useId` for `aria-labelledby`/`aria-describedby` ids, not hardcoded strings.
- Development is **frontend-first**: Phases 1–5 build the UI against mock data and TypeScript interfaces, then Phase 6+ adds the Express/Postgres backend. Keep mock data separate from components so it can be swapped for API calls later.

## Commands

All frontend commands run from `client/`:

```bash
npm run dev       # Vite dev server
npm run build     # tsc type-check, then vite build
npm run lint      # eslint .
npm run preview   # serve the production build
npm test          # run all tests once (Vitest)
```

- `npm test` runs every test once; `npm run test:watch` re-runs on save. Tests sit next to the code they cover (`*.test.ts(x)`).
- Test helpers in `src/test/`: `renderRoutes` (in-memory router + a fixed guest/student auth value, so tests don't depend on `AuthProvider`'s hand-edited `currentUser`) and `seededRandom`/`fixedRandom` (repeatable draws; Leitner functions take `rng` as a parameter for this).
- Test files are type-checked by `tsc`, so the ES2020 target applies to them too (no `.at()`).
- TypeScript is pinned to `~6.0` because `typescript-eslint` doesn't support TS 7 yet. Don't upgrade TypeScript until a `typescript-eslint` release allows it.
- ESLint lints only `**/*.{ts,tsx}` (with `typescript-eslint` recommended rules).
- `tsconfig.json` is strict with `noUnusedLocals`/`noUnusedParameters`, so unused code fails `npm run build`.

## Domain rules (easy to get wrong)

- **Content hierarchy:** Subject → FlashcardSet → Flashcard. Subjects and sets have publish/archive status; guests only see published content.
- **A set holds at most 25 cards.** This keeps Leitner sessions a manageable length. The "deal a hand of ~7 cards" idea was rejected in favor of this cap; the whole set is in the draw from the start.
- **Self-assessment scale 1–4** is shared by Study Mode and Test Mode (1 = don't understand, 2 = understand but not memorized, 3 = memorized but needs better terminology, 4 = mastered).

### Study Mode (Leitner, never scored)

- Two parts: **browse** (flip through a set's cards freely, no grading) and a **Leitner study session**.
- **Browse is authenticated-only**, as an incentive to sign up. A set's overview page shows students its full question bank; guests see only the first 3 cards, blurred, behind a sign-up prompt (a nudge, not access control: with a backend the API sends guests only those 3). Don't build guest browse (previous/next, card position, sequential/shuffled order).
- The session shows progress: cards remaining, plus cards already removed (mastered vs. retired at the answer limit). The UI says "retired" for cards that hit the limit.
- **Never show boxes in the UI** (no "Box 1" chips or per-box counts). Boxes are internal to the draw; users only see their tries ("Try 2 of 3") and the grades they gave each try this session.
- Leitner state belongs to **one study session**. Nothing carries over between sessions, and Study Mode **never writes test scores** or feeds assessment statistics. The backend only supplies starting grades; the session itself runs on the client.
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
- Saves `TestSession` + `TestResponse` (with question/answer snapshots) to the user's history. These scores are the user's only recorded progress. They drive the dashboard "report card" (averages, strongest/weakest subjects and concepts), admin analytics, and the starting boxes for authenticated study sessions.

### General

- Keep Leitner math, timer logic, and dashboard calculations in standalone functions/hooks, not in UI components.
- Admin authorization must be enforced on the backend.
