# Project Overview

SWE Handbook (formerly "MERN Handbook") is a flashcard-based interview prep platform. It has three roles (guest, authenticated user, admin) and two learning modes: Leitner study sessions and separate self-graded tests.

Source-of-truth specs: [README.md](../../README.md) (features, data entities) and [docs/devnotes/roadmap.md](../../docs/devnotes/roadmap.md) (phased plan, behavioral rules). Read the roadmap phase before implementing a feature, and don't build features from later phases early.

## Stack

- **Frontend:** React 19 + TypeScript 6.0, Vite, React Router v7 (import from `react-router`, not `react-router-dom`), Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config` file).
- **Backend (planned):** Node + Express + TypeScript, REST.
- **Database (planned):** PostgreSQL with **raw SQL via `pg`, no ORM**. Writing SQL by hand (joins, CTEs, aggregates, transactions) is an explicit learning goal. Always use parameterized queries.
- **Testing (planned):** Vitest + React Testing Library.

## Current state

- Very early: `client/` is a freshly scaffolded Vite app (`App.tsx` is a placeholder), and `server/` is empty.
- Development is **frontend-first**: Phases 1–5 build the UI against mock data and TypeScript interfaces, then Phase 6+ adds the Express/Postgres backend. Keep mock data separate from components so it can be swapped for API calls later.

## Commands

All frontend commands run from `client/`:

```bash
npm run dev       # Vite dev server
npm run build     # tsc type-check, then vite build
npm run lint      # eslint .
npm run preview   # serve the production build
```

- No test runner yet. Vitest is planned for Phase 1.
- TypeScript is pinned to `~6.0` because `typescript-eslint` doesn't support TS 7 yet. Don't upgrade TypeScript until a `typescript-eslint` release allows it.
- ESLint lints only `**/*.{ts,tsx}` (with `typescript-eslint` recommended rules).
- `tsconfig.json` is strict with `noUnusedLocals`/`noUnusedParameters`, so unused code fails `npm run build`.

## Domain rules (easy to get wrong)

- **Content hierarchy:** Subject → FlashcardSet → Flashcard. Subjects and sets have publish/archive status; guests only see published content.
- **Self-assessment scale 1–4** is shared by Study Mode and Test Mode (1 = don't understand, 2 = understand but not memorized, 3 = memorized but needs better terminology, 4 = mastered).

### Study Mode (Leitner, never scored)

- Two parts: **browse** (flip through a set's cards freely, no grading) and a **Leitner study session**.
- Leitner state belongs to **one study session**. Nothing carries over between sessions, and Study Mode **never writes test scores** or feeds assessment statistics. The backend only supplies starting grades; the session itself runs on the client.
- A card's box is its latest grade (1–3), which sets how likely it is to be shown again:
  - Box 1: 75% chance.
  - Box 2: 50% chance.
  - Box 3: 25% chance.
  - Grade 4: **mastered**. The card is removed from the session immediately.
- Starting boxes:
  - Guests: every card starts in Box 1.
  - Authenticated users: each card starts at the grade from its **most recent test**, with a 4 capped to Box 3 so mastered concepts are still reviewed once. Untested cards start in Box 1.
- Upcoming questions are **re-randomized after every answer**. Within the upcoming selection, a Box 1 card appears 3 times, a Box 2 card 2 times, and a Box 3 card once.
- Each card gets at most **3 answers, including its first showing**. After its third answer it is removed and never considered again, mastered or not.
- The session **ends when no cards remain**, i.e., every card is either mastered or has been answered 3 times.

### Test Mode (scored, independent of Leitner)

- Authenticated only. User picks a subject and set; **every card in the set is shuffled and appears exactly once**.
- One question at a time, with a per-question timer (30s default, user-configurable) that restarts on each question.
- No grading before the answer is revealed, and no advancing before grading. When the timer expires, the question is **auto-graded 1** and the test moves on. Guard against the timer advancing more than one question at a time, and clean it up on leave/restart.
- Saves `TestSession` + `TestResponse` (with question/answer snapshots) to the user's history. These scores are the user's only recorded progress. They drive the dashboard "report card" (averages, strongest/weakest subjects and concepts), admin analytics, and the starting boxes for authenticated study sessions.

### General

- Keep Leitner math, timer logic, and dashboard calculations in standalone functions/hooks, not in UI components.
- Admin authorization must be enforced on the backend.
