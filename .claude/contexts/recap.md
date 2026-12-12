# Session Recap

_Last updated: 2026-12-12_

Stable facts and domain rules are in [project-overview.md](project-overview.md) (now including the card content pipeline). The API's design is in [api-design.md](../../docs/devnotes/api-design.md). Older recaps are in [history.md](history.md); the previous one (backend tests, server-unreachable behavior, deployment notes) is the last entry there and its open items still apply. Testing per phase: [testing-plan.md](testing-plan.md); open test questions: [test-todos.md](test-todos.md).

## Where things stand

The app is built and committed (last commit `74d6d71`, backend tests). This session was **content only**: Claude coordinated `quizlet-transformer` agents that turn the user's Quizlet exports into interview-prep card sets. **No app code changed.** The one uncommitted code change, `server/server.ts` ("Database connected" → "Database connected successfully!"), is the user's own.

**Next steps, in order:**
1. **DSA:** the user's 13 Data Structures & Algorithms exports are saved in `docs/raw/data-structures-and-algorithms/` (01-big-o … 13-sorts). **Don't start the agent until the user says so.** When they do: one agent, slug `data-structures-and-algorithms`; tell it 4 cards have empty answers (max depth of a binary tree, invert a binary tree, validate a BST, divide and conquer in Merge Sort) and to write them; flag course-specific cards (gift-box/orange-ball recursion example, "node 18/21" traversal, hash table `bolts`/`washers` indexes, `#rInsert`, the "7 address spaces"/"multiply by 23" hash) for generalizing; known errors to fix: heap child/parent formulas are only right for 1-based arrays, "linked lists are trees", "Quick Sort is O(1) space" (O(log n) stack), "O(n²) grows exponentially", "array shift/unshift both O(1) for queues", "Big O = worst case" (it's an upper bound), recursive BST `minValue`.
2. The user adds the finished cards to Neon through the admin pages.
3. Gaps Claude suggested (user hasn't answered): **SQL queries/PostgreSQL** (most important; their own app uses raw SQL), TypeScript, testing, deployment basics. `docs/research/postgresql/` and `typescript/` exist but are empty (another session made them).
4. App items carried over from the previous recap (history.md): fix `server/.env` line 8 if it still reads `Local: DATABASE_URL=` (checked 2026-12-12: no line starts with `Local:` now, so probably fixed), Phase 13 QA, deployment.

## Content built this session (`docs/research/`, counts as of writing)

| Subject (slug) | Sets | Cards | Notes |
|---|---|---|---|
| react | 14 | 204 | 01–12 concepts; 13–14 "React Scenarios" (State, Events and Forms; Effects, Data Fetching and Performance) from `raw/react/14-react-interview-questions.md` |
| nodejs | 7 | 102 | |
| express | 9 | 127 | Express 5 syntax throughout |
| mongodb | 11 | 139 | |
| database-concepts | 2 | 33 | general, meant to sit beside a future SQL subject |
| web-fundamentals | 6 | 94 | grew from the 6 cards the JavaScript run moved there |
| developer-tools | 5 | 57 | 01–03 git, 04 Postman, 05 Frontend Component Workflow (2 cards: Storybook, Figma-to-component; small on purpose) |

Also present, made by **other sessions running at the same time** (don't assume this session made them): javascript (17 sets, 308), html (1, 21), css (2, 24), and "interview questions" merges into nodejs and express (logged in their `_subject.md`). Counts above include those merges.

How the raw cards were split: the user's Node/Express/MongoDB course pastes were split by Claude card by card across `raw/nodejs`, `raw/express`, `raw/mongodb`, `raw/database-concepts` and `raw/web-fundamentals` (HTTP, REST, DNS, auth concepts, web attacks went to web-fundamentals). Git and Postman cards went to `raw/developer-tools`.

`_belongs-elsewhere.md` files remain in express, mongodb, nodejs, web-fundamentals, javascript and react. Claude checked the backend ones: nearly every card is already covered in its target subject, so they were left alone. React's 4 were placed (frontend env vars → javascript set 16, Core Web Vitals → web-fundamentals set 01, Storybook and Figma → developer-tools set 05) and logged in each `_subject.md`.

## Decisions and their reasons

- **One agent per subject; several can run in parallel.** When related subjects run together, give every agent the same **ownership map** (which subject owns which topics) so they don't write the same cards. Claude reviews across subjects afterwards.
- **Duplicates across sets and subjects are fine; never within one set** (user, 2026-12-12).
- **Interview-question sets get merged into the subject's topic sets, not a separate "interview prep" section** (the site is already interview prep; separate sets would repeat topics). **Scenario questions** ("A child re-renders when…", "How would you fix…") go in their own "<Subject> Scenarios: …" sets at the end (user approved for React).
- **Re-running a subject that already has sets:** tell the agent to fold new cards into the existing sets, merge same-question cards, append to `_subject.md`, and split sets past 30, not rebuild.
- **Don't send cards to an agent until the user says so**; some messages say "send right away".
- Cards that fit no subject → a new subject (`developer-tools` was created at the user's request).
- Agents exceeded the ~10% additions guideline (20–25%) where raw material was thin; the user didn't object. Each `_subject.md` lists additions and "Unsure" items (e.g. Mongoose 9 dropping `next()`, Express 5 query parser, `express-mongo-sanitize`/`hpp` with Express 5, Tailwind v4 dark mode, Postman UI labels, styled-components maintenance mode).
- Claude told the user honestly that it has read the raw cards and question lines but not most finished answers; offered to spot-check high-value sets (Web Fundamentals authentication, React effects). Not taken up yet.

## Open items

- Spot-check offer above, unanswered.
- Gap subjects (SQL, TypeScript, testing, HTML/CSS accessibility, deployment) suggested; HTML and CSS have since been started by another session.
- All app open items from the previous recap (in history.md): untested client code list, low-priority test gaps, deployment checklist, `sslmode=verify-full` question, small carried-over items.

## Working with this user

- **Content work:** they paste Quizlet sets as `// title` + `Question? - Answer` blocks, often several per message and mid-task. Save each verbatim to `docs/raw/<slug>/NN-<title-slug>.md` with a `// Title` first line, numbered in order, then wait for "send it". Brief agents tightly (known errors, course specifics to generalize, ownership map, existing sets to keep) and run them in the background; report each result in a short table plus corrections, cuts, additions and what needs their decision.
- They ask "is this useful for interviews?" style questions: answer honestly about what Claude has and hasn't verified.
- Everything from the previous recap's "Working with this user" still applies (in history.md): Claude writes, they approve; explain SQL line by line; tests and agents only when asked; they do browser checks; they commit themselves (no `git add`/commit/`git mv`); terse answers, recommend rather than survey; keep security proportionate; don't use their Gmail externally.
- **Shell:** zsh, so unquoted globs that match nothing abort the command (use `ls | grep` or check existence first).

## Verification status

2026-12-12, at `74d6d71` plus the user's one-line `server/server.ts` change: `client/` `npx tsc -p .`, `npm run lint` and `npm run build` **pass** (chunk-size warning as before). No tests run this session (no code changed).
