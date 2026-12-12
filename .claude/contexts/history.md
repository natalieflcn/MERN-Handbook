---

<!-- Archived by /refresh on 2026-12-05 15:22 -->

# Session Recap

_Last updated: 2026-12-04_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands) are in [project-overview.md](project-overview.md). This file covers session history: what's built, why, and what's open.

## Where things stand

Phase 1 (frontend foundations). Done so far:
- Vite + React + TS app with Tailwind v4 working.
- Client-side routing with role-based layouts and guards.
- Mock auth.
- Home page scaffolded as placeholder sections.

All other pages are `<div>` placeholders. Nothing is built in `server/`. No test runner yet.

## Code architecture (as built)

All paths are under `client/src/`.

**Auth (mock, in-memory)**
- `auth/AuthContext.ts`:
  - `Role = "student" | "admin"`.
  - `User { id, name, role }`.
  - Context value `{ user: User | null, login: () => void, logout: () => void }`. A `null` user means guest.
- `auth/AuthProvider.tsx`:
  - `MOCK_USERS` record, plus a `currentUser` constant that the **user edits by hand** to choose which mock user `login()` logs in.
  - Currently set to `MOCK_USERS.admin`.
  - State starts as `null`. There is no persistence, so a page refresh logs you out (accepted).
- `auth/useAuth.ts`: the hook; throws if used outside the provider.
- `auth/homePath.ts`: `homePathFor(role)` returns `/admin/dashboard` for admins and `/dashboard` for students. It lives in its own file because `react-refresh/only-export-components` forbids non-component exports in `guards.tsx`, and a future login form will need it.

**Routing (`router/`)**
- `App.tsx` wraps `<RouterProvider router={AppRouter}>` in `<AuthProvider>`.
- `AppRouter.tsx` (`createBrowserRouter`) has three top-level routes:
  - `"/"`: element `RootLayout`, children `[...PublicRoutes, ...StudentRoutes]`.
  - `"/admin"`: `RequireRole role="admin"`, then `AdminLayout`, then `AdminRoutes`. The guard is outside the layout, so non-admins never see the admin nav.
  - `"/logout"`: `features/auth/components/Logout.tsx`. It calls `logout()` and then `navigate("/")` in the same effect, so `/` renders already logged out. A `<Navigate>` would fire first and bounce the user through `/dashboard`.
  - There is no top-level `"*"`. Each group defines its own 404.
- `guards.tsx` (all render `<Outlet />` when allowed):
  - `RequireRole({ role })`: guest goes to `/login` (saving `state.from`); wrong role goes to `/unauthorized`.
  - `DenyRole({ role })`: that role goes to `/unauthorized`.
  - `GuestOnly`: logged-in users go to `homePathFor(role)`.
- `PublicRoutes.tsx`:
  - `DenyRole admin` wraps `study` and `resources`.
  - `unauthorized` is open to everyone.
  - `GuestOnly` wraps the index (`HomePage`), `login`, `signup`, `forgot-password` and `reset-password`.
  - `"*"` is the 404.
- `StudentRoutes.tsx`: `RequireRole student` wraps `dashboard` and `test`.
- `AdminRoutes.tsx`: index redirects to `dashboard`; also `dashboard`, `sets`, `users`, and `"*"` for the 404.

**Resulting behavior**
- Guest:
  - can see home, study, resources, and the login/signup pages.
  - goes to `/login` from `/dashboard`, `/test` or `/admin/*`.
- Student:
  - goes from `/` and `/login` to `/dashboard`.
  - goes to `/unauthorized` from `/admin/*`.
- Admin:
  - goes from `/` and `/login` to `/admin/dashboard`.
  - goes to `/unauthorized` from `/study`, `/resources`, `/test` and `/dashboard`.
  - sees `/unauthorized` and the 404 page with the admin nav.

**Layouts (`components/layouts/`)**
- `RootLayout` **never redirects**. It picks the layout by role: guest gets `MainLayout`, student gets `StudentLayout`, admin gets `AdminLayout`. The guards decide access.
- Main, Student and Admin layouts each render `<XNavBar />`, `<MainContent />` (`<main><Outlet/></main>`) and `<Footer />`.

**Navigation (`components/ui/navigation/`)**
- `NavBar.tsx` uses `<NavLink end>`. It must stay client-side: `<a href>` reloads the page and wipes the in-memory auth.
- `MainNavBar`, `StudentNavBar` and `AdminNavBar` define their `NavItem[]` lists.
- Admin links are `/admin/...`. The guest Home link is `/`.
- Types are in `navigation/types.tsx`.

**Features**
- `features/auth/pages/Login.tsx`: placeholder button "Log in (mock)" that calls `login()`. It's styled with Tailwind so it looks clickable, since Tailwind's base styles remove button styling.
- `features/guest/home/page/HomePage.tsx` composes the placeholder sections in `features/guest/home/components/`: Hero, Mission, Study, Test, Dashboard, Resources, Footer.

**Styling**
- `index.css` starts with `@import "tailwindcss";` (required; without it no utilities are generated).
- An `@theme` block defines the palette tokens `--color-{green,red,light,dark}-{0,100,200}`, which produce classes like `bg-green-100` and `text-dark-200`.
- `:root` holds fonts and base colors.
- VS Code's "Unknown at rule @theme" warning is editor-only; the Tailwind CSS IntelliSense extension fixes it.

## Decisions and their reasons

- **TypeScript is pinned to `~6.0`:** `typescript-eslint` (8.74) supports only TS 6.0 and below. The user chose this over force-installing or skipping TS linting.
- **Mock login uses a hand-edited `currentUser` constant, not `login(role)`:** this is the user's own design. Don't change it to take a role.
- **Admins get `/unauthorized` on guest and student pages:** chosen by the user. `/dashboard` for admins now also goes to `/unauthorized`; the user hasn't said whether to restore the `/admin/dashboard` redirect for that route.
- **404 is defined per route group, not with a shared `RoleLayout`:** the user rejected `RoleLayout` as unnecessary. It was created and then deleted.
- **Domain rules** were settled through Q&A and are recorded in project-overview.md. Starting boxes come from the latest test grade (4 becomes Box 3), not an average.

## Open items

Suggestions the user hasn't acted on (don't push; mention only if relevant):
- Folder naming is inconsistent: `features/auth/pages/` vs `features/guest/home/page/`.
- There are two auth locations: `src/auth/` (context) and `src/features/auth/` (pages). Option: move the context into `features/auth/context/`.
- The role-specific nav bars sit in `components/ui/navigation/`; they might belong next to the layouts.
- `HomePage` renders `HomePageFooter` and the layout also renders `Footer`, so guests see two footers. Maybe rename it to `HomePageCTA`.
- `navigation/types.tsx` contains no JSX, so it should be `.ts`.
- Optional `"typecheck": "tsc"` npm script (`tsc` isn't global; use `npx tsc` from `client/`).
- README still describes `UserCardProgress` as "Individual average recorded progress," which is stale; latest grades can come from `TestResponse`.
- project-overview "Current state" may lag behind the code; check it against this recap.

## Working with this user

- **Learning project:** the user asks "why" questions, so explain reasoning briefly, especially for React Router and TS behavior.
- **The user often edits Claude's proposed files before accepting them, or edits files between turns.** Always re-read a file before building on it.
- **When the user's code has a bug, keep their design and make the minimal fix**, explaining what was wrong (e.g. `setUser(user)` vs `setUser(currentUser)`). Don't swap in a different approach without asking.
- **The user owns structure decisions:** suggest refactors and folder moves, but don't make them unasked.
- **Verify every change** with `npx tsc`, `npm run lint` and `npm run build` from `client/`. Say plainly when browser behavior wasn't checked.
- **Be honest when an earlier claim was wrong.** Example: the "admins can't see `/unauthorized`" concern was moot under the old `RootLayout`.

## Verification status

At the time of writing, `npx tsc`, `npm run lint` and `npm run build` all pass in `client/`. Routing has not been tested in a browser by Claude; the user tests manually.


---

<!-- Archived by /refresh on 2026-12-05 18:34 -->

# Session Recap

_Last updated: 2026-12-05_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md).

## Where things stand

Phase 1 (frontend foundations). Routing, role-based layouts, guards and mock auth were done earlier (unchanged, see below). This session built the **guest Home page** (dark theme, all seven sections styled, interactive demos, animations) and **settled the Study Mode draw rules** (now in project-overview). Every other page (`/study`, `/resources`, `/login`, `/signup`, dashboards…) is still a placeholder `<div>` with no styling. The Home page is essentially done; next is probably the other pages. `server/` is empty; no test runner yet. Last commit: `71a96ba` (carousel). Uncommitted since: the Leitner scale (`LeitnerScalePreview`), its pulse-glow, deleting `IllustrationPlaceholder`, and doc updates (README, project-overview).

## Code architecture (as built)

All paths are under `client/src/`.

**Auth, routing, guards** (unchanged this session)

- Mock in-memory auth: `auth/AuthContext.ts` (`Role`, `User`, `{ user, login, logout }`, `null` = guest), `auth/AuthProvider.tsx` (`MOCK_USERS` + a `currentUser` constant the **user edits by hand**), `auth/useAuth.ts`, `auth/homePath.ts` (`homePathFor(role)`). No persistence: refresh logs out (accepted).
- `router/AppRouter.tsx`: `"/"` → `RootLayout` with `[...PublicRoutes, ...StudentRoutes]`; `"/admin"` → `RequireRole admin` → `AdminLayout` → `AdminRoutes`; `"/logout"` → `Logout.tsx` (calls `logout()` then `navigate("/")` in one effect). Each route group has its own `"*"` 404.
- `router/guards.tsx`: `RequireRole` (guest → `/login`, wrong role → `/unauthorized`), `DenyRole` (that role → `/unauthorized`), `GuestOnly` (logged in → `homePathFor`). Admins get `/unauthorized` on `/study`, `/resources`, `/test`, `/dashboard`.
- `PublicRoutes.tsx`: `DenyRole admin` wraps `study` and `resources` (now `features/guest/resources/page/Resources.tsx`, a heading-only placeholder); `GuestOnly` wraps index (`HomePage`), `login`, `signup`, `forgot-password`, `reset-password`.
- `RootLayout` never redirects; it picks Main/Student/Admin layout by role. Each layout = `XNavBar` + `MainContent` (`<main className="flex-1"><Outlet/></main>`) + `Footer`.

**Styling foundations (`index.css`, `client/index.html`)**

- `index.html` loads Google Fonts (Inter, Space Grotesk, JetBrains Mono), title "SWE Handbook", meta description.
- `@theme`: the user's palette `--color-{green,red,orange,light,dark}-{0,100,200}` (orange was added by the user), plus Claude-added tokens: `band` (#131313 alternate section bg), `surface-100/200/300`, `line-100/200/300`, `muted-100/200` (text; `dark-0` fails contrast so isn't used for text), `green-tint/edge/deep`, `red-tint/edge`, `amber-0/tint/edge`; fonts `font-sans` / `font-display` / `font-mono`.
- Animations in `@theme` (all applied with `motion-safe:`): `animate-glow` (small dot halo), `animate-pulse-glow` (panel halo), `animate-float` (hero card), `animate-shimmer` (CTA sweep), `animate-marquee-left/right` (Mission carousel, 100s).
- `@utility page-container`: centered 1120px column with 1.5rem side padding. Sections are full-width (backgrounds reach the edges); their content uses `page-container`.
- `#root` is no longer 1126px / text-centered (removed so sections can be full-bleed). Base font size lives on `body` (17px, 16px under 1024px), not `:root`, so Tailwind `rem` = 16px.
- VS Code's "Unknown at rule @theme" warning is editor-only.

**Shared UI**

- `components/ui/ButtonLink.tsx`: router `<Link>` styled as button, `variant="primary" | "secondary"`, `min-h-12`.
- `components/ui/navigation/NavBar.tsx`: brand is `{SWE}` in green mono + "Handbook" (user changed from `[swe]`; `aria-label="SWE Handbook"`); page-container; active/hover link states. `assets/SWEHandbook.svg` (user's green book logo, 285 KB) is no longer used.
- `components/layouts/Footer.tsx`: user's content (name, ©, globe/LinkedIn/GitHub icons, not yet links) wrapped in page-container with a top border.

**Home page (`features/guest/home/`)** — `page/HomePage.tsx` renders sections in order; backgrounds alternate dark (`dark-200`) / lighter (`band`, with `border-y border-line-100`):

1. `HomePageHero` (dark): `GlowDot` label, h1, two `ButtonLink`s (`/study`, `/signup`), and `HeroFlashcard`: 3 sample cards; reveal answer, then grade 1–4 to advance. Grade buttons are disabled until reveal, neutral by default, tinted on hover/focus (`enabled:` variant). The card stack floats and pauses on hover/focus-within.
2. `HomePageMission` (band): centered text, then two marquee rows (top moves right, bottom left) of 7 `TopicCard`s each (14 topics; 8 were added as placeholders). Each row renders its cards twice and slides by -50% for a seamless loop; one copy must be wider than the screen (≥7 cards × 312px). Hover pauses a row; edges are faded with `mask-image`; capped at 1920px. Screen readers get a hidden `sr-only` list; the moving rows are `aria-hidden`. Reduced motion: static, wrapped rows.
3. `HomePageStudy` (dark): `FeatureIntro` + `CheckList` + `ButtonLink` + `LeitnerScalePreview`: an `<ol>` of 4 grade rows (tinted row + solid number badge + label + description), right column "N×" (3/2/1/0) with 3 mini card slots filled to the weight. The Mastered row has `animate-pulse-glow`.
4. `HomePageTest` (band): `TestPreview`: interactive question card. `useLoopingCountdown(30, running)` (`hooks/useLoopingCountdown.ts`) loops 30→0; the progress bar drains (transition skipped on reset). Options are buttons; clicking one locks it (`aria-pressed`), dims the others and stops the timer for good. User-written `switch (selected)` sets the feedback message per grade.
5. `HomePageDashboard` (dark): `FeatureIntro` + `CheckList` + `ReportCardPreview` (from user mockup `docs/mockups/v2/Report_Card.png`): donut overall average, strongest/weakest tiles, "Recommended Sets to Review" rows for the 2 weakest. Bars fill on a neutral track; `scoreTone` color bands (user-tuned: ≥70 green, ≥60 orange, else red). `role="img"` with a full `aria-label`.
6. `HomePageResources` (band): heading (h2 via `FeatureIntro as="h2"`), "Browse Resources" link, 3 cards (Documentation, Tutorials & Courses, Job Boards).
7. `HomePageCTA` (dark): green-tint panel with `overflow-hidden`, a `motion-safe:block` shimmer span, content in a `relative` wrapper; links to `/signup` and `/login`.

- Shared pieces: `FeatureIntro.tsx` (eyebrow pill with `GlowDot`, heading `as` h2/h3, children; also exports `CheckList`), `GlowDot.tsx`.

**Design canvas (outside the repo):** "SWE Handbook — Home Page Mockup", slug `d60234b4-c791-42fb-8bb0-051939e5e766`. Holds the original full-page mockup plus Study options A–F and Report card options A–B. The code has since diverged from it (code is the source of truth). The user's own sketches are in `docs/mockups/v1`, `v2`.

## Decisions and their reasons

- **Study Mode draw rules (settled this session, recorded in project-overview):** the box sets _how soon_ a card returns, not _whether_: every unmastered card returns until its 3-answer cap. Next card = weighted random draw (Box 1 ×3, Box 2 ×2, Box 3 ×1), skipping the card just answered unless it's the only one left. **Never describe boxes as "75% / 50% / 25% chance"** (that was wrong; the weights are relative draw rates). **Rejected:** a per-card "points/budget/lives" system and making grades consume extra tries. The user wants one simple rule users don't have to think about, and to keep the 3-try cap.
- **Landing-page wording** for weights is "3× / 2× / 1× / 0×" (relative to a card rated 3), not percentages.
- **Grade colors:** 1 red, 2 orange, 3 light green, 4 green, as tinted panels with a solid badge. Solid bright-green blocks with white text were avoided for contrast.
- **Dark-only theme** (`color-scheme: dark`), with the user's palette kept intact and extra tokens added beside it.
- **Placeholder copy/data** (topic concepts, the 8 extra topics, sample flashcards, report card numbers) is illustrative; the user edits copy freely.
- **No Figma:** design straight to code (plus the canvas for comparing options).
- Earlier decisions still stand: TS pinned to `~6.0`; mock login via the hand-edited `currentUser`; admins get `/unauthorized` on guest and student pages; per-group 404s (`RoleLayout` rejected).

## Open items

- **Contrast bug:** the `LeitnerScalePreview` Mastered badge is `bg-green-100 text-light-0` (white on #20b621 ≈ 2.6:1, fails). The user set it; Claude suggested `text-dark-200` (≈7:1). Not yet answered.
- **Shimmer comment** in `index.css` says the sweep is ~1.2s; with the user's 4s cycle it's ~0.8s.
- **Copy:** Study checklist has a typo, "accomodate". The canvas mockups still show old "75%" wording (canvas only).
- The `NavItem` type can't style "Login" as an outlined button (needs an optional field; the user's call). Footer icons aren't links. `SWEHandbook.svg` is unused (delete or keep is the user's call).
- Older suggestions not acted on (don't push): inconsistent folders (`features/auth/pages/` vs `features/guest/home/page/`); two auth locations (`src/auth/` vs `src/features/auth/`); nav bars might belong next to layouts; optional `"typecheck"` npm script; README still calls `UserCardProgress` "average recorded progress".
- Nothing has been checked in a browser by Claude (animations, carousel loop point, layout at phone widths). The user tests manually.

## Working with this user

- **Learning project:** explain the "why" briefly (they asked about TS errors, probability math, etc.).
- **The user edits files constantly, between turns and even mid-task** (copy, colors, timings, structure). Always re-read a file right before editing; if an Edit fails, re-read and retry with small edits. Treat their changes as intended; point out problems rather than reverting.
- **When their code has a bug, keep their design and make the minimal fix**, explaining what was wrong (e.g. `switch (selected.value:number)` → `switch (selected)`).
- **The user owns structure and product decisions:** suggest, don't impose. For domain/rule questions, lay out options with a recommendation and let them choose.
- **Design work:** they like seeing options as mockups on the canvas, then picking one to build. They often supply their own mockup images and welcome theme and wording improvements.
- They welcome being told when their idea has a flaw (e.g. the Leitner probability question).
- **Verify every change** with `npx tsc`, `npm run lint`, `npm run build` from `client/`, and say plainly that browser behavior wasn't checked.
- Commits: the user commits themselves; don't commit unless asked.

## Verification status

At the time of writing (2026-12-05), `npx tsc`, `npm run lint` and `npm run build` all pass in `client/`.

---

<!-- Archived by /refresh on 2026-12-05 21:43 -->

# Session Recap

_Last updated: 2026-12-05_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md).

## Where things stand

Phase 1 (frontend foundations). Routing, role-based layouts, guards and mock auth were built earlier (see below). The guest **Home page** is done. This session built the **Resources page** (data-driven, with a smooth-scroll jump menu). The user's commit `c5aa996` calls it "complete". The other pages (`/study`, `/login`, `/signup`, dashboards…) are still unstyled placeholder `<div>`s; the next step is probably one of those. `server/` is empty and there's no test runner yet. Uncommitted: only `.claude/` docs, README, mockup PNGs and `tsconfig.tsbuildinfo`. **The build currently fails** (see Verification status).

## Code architecture (as built)

All paths are under `client/src/`.

**Auth, routing, guards** (unchanged this session)

- Mock in-memory auth: `auth/AuthContext.ts` (`Role`, `User`, `{ user, login, logout }`, `null` = guest), `auth/AuthProvider.tsx` (`MOCK_USERS` + a `currentUser` constant the **user edits by hand**), `auth/useAuth.ts`, `auth/homePath.ts` (`homePathFor(role)`). No persistence: refresh logs out (accepted).
- `router/AppRouter.tsx`: `"/"` → `RootLayout` with `[...PublicRoutes, ...StudentRoutes]`; `"/admin"` → `RequireRole admin` → `AdminLayout` → `AdminRoutes`; `"/logout"` → `Logout.tsx` (calls `logout()` then `navigate("/")` in one effect). Each route group has its own `"*"` 404.
- `router/guards.tsx`: `RequireRole` (guest → `/login`, wrong role → `/unauthorized`), `DenyRole` (that role → `/unauthorized`), `GuestOnly` (logged in → `homePathFor`). Admins get `/unauthorized` on `/study`, `/resources`, `/test`, `/dashboard`.
- `PublicRoutes.tsx`: `DenyRole admin` wraps `study` and `resources` (`features/guest/resources/page/Resources.tsx`); `GuestOnly` wraps index (`HomePage`), `login`, `signup`, `forgot-password`, `reset-password`.
- `RootLayout` never redirects; it picks Main/Student/Admin layout by role. Each layout = `XNavBar` + `MainContent` (`<main className="flex-1"><Outlet/></main>`) + `Footer`.

**Styling foundations (`index.css`, `client/index.html`)**

- `index.html` loads Google Fonts (Inter, Space Grotesk, JetBrains Mono), title "SWE Handbook", meta description.
- `@theme`: the user's palette `--color-{green,red,orange,light,dark}-{0,100,200}` (orange was added by the user), plus Claude-added tokens: `band` (#131313 alternate section bg), `surface-100/200/300`, `line-100/200/300`, `muted-100/200` (text; `dark-0` fails contrast so isn't used for text), `green-tint/edge/deep`, `red-tint/edge`, `amber-0/tint/edge`; fonts `font-sans` / `font-display` / `font-mono`.
- Animations in `@theme` (all applied with `motion-safe:`): `animate-glow` (small dot halo), `animate-pulse-glow` (panel halo), `animate-float` (hero card), `animate-shimmer` (CTA sweep), `animate-marquee-left/right` (Mission carousel, 100s).
- `@utility page-container`: centered 1120px column with 1.5rem side padding. Sections are full-width (backgrounds reach the edges); their content uses `page-container`.
- `#root` is no longer 1126px / text-centered (removed so sections can be full-bleed). Base font size lives on `body` (17px, 16px under 1024px), not `:root`, so Tailwind `rem` = 16px.
- VS Code's "Unknown at rule @theme" warning is editor-only.

**Shared UI**

- `components/ui/ButtonLink.tsx`: router `<Link>` styled as button, `variant="primary" | "secondary"`, `min-h-12`.
- `components/ui/navigation/NavBar.tsx`: brand is `{SWE}` in green mono + "Handbook" (user changed from `[swe]`; `aria-label="SWE Handbook"`); page-container; active/hover link states. `assets/SWEHandbook.svg` (user's green book logo, 285 KB) is no longer used.
- `components/layouts/Footer.tsx`: user's content (name, ©, globe/LinkedIn/GitHub icons, not yet links) wrapped in page-container with a top border.

**Home page (`features/guest/home/`)** — `page/HomePage.tsx` renders sections in order; backgrounds alternate dark (`dark-200`) / lighter (`band`, with `border-y border-line-100`):

1. `HomePageHero` (dark): `GlowDot` label, h1, two `ButtonLink`s (`/study`, `/signup`), and `HeroFlashcard`: 3 sample cards; reveal answer, then grade 1–4 to advance. Grade buttons are disabled until reveal, neutral by default, tinted on hover/focus (`enabled:` variant). The card stack floats and pauses on hover/focus-within.
2. `HomePageMission` (band): centered text, then two marquee rows (top moves right, bottom left) of 7 `TopicCard`s each (14 topics; 8 were added as placeholders). Each row renders its cards twice and slides by -50% for a seamless loop; one copy must be wider than the screen (≥7 cards × 312px). Hover pauses a row; edges are faded with `mask-image`; capped at 1920px. Screen readers get a hidden `sr-only` list; the moving rows are `aria-hidden`. Reduced motion: static, wrapped rows.
3. `HomePageStudy` (dark): `FeatureIntro` + `CheckList` + `ButtonLink` + `LeitnerScalePreview`: an `<ol>` of 4 grade rows (tinted row + solid number badge + label + description), right column "N×" (3/2/1/0) with 3 mini card slots filled to the weight. The Mastered row has `animate-pulse-glow`.
4. `HomePageTest` (band): `TestPreview`: interactive question card. `useLoopingCountdown(30, running)` (`hooks/useLoopingCountdown.ts`) loops 30→0; the progress bar drains (transition skipped on reset). Options are buttons; clicking one locks it (`aria-pressed`), dims the others and stops the timer for good. User-written `switch (selected)` sets the feedback message per grade.
5. `HomePageDashboard` (dark): `FeatureIntro` + `CheckList` + `ReportCardPreview` (from user mockup `docs/mockups/v2/Report_Card.png`): donut overall average, strongest/weakest tiles, "Recommended Sets to Review" rows for the 2 weakest. Bars fill on a neutral track; `scoreTone` color bands (user-tuned: ≥70 green, ≥60 orange, else red). `role="img"` with a full `aria-label`.
6. `HomePageResources` (band): heading (h2 via `FeatureIntro as="h2"`), "Browse Resources" link, 3 cards (Documentation, Tutorials & Courses, Job Boards).
7. `HomePageCTA` (dark): green-tint panel with `overflow-hidden`, a `motion-safe:block` shimmer span, content in a `relative` wrapper; links to `/signup` and `/login`.

- Shared pieces: `FeatureIntro.tsx` (eyebrow pill with `GlowDot`, heading `as` h2/h3, children; also exports `CheckList`), `GlowDot.tsx`.

**Resources page (`features/guest/resources/`)**: one data file, two reusable components, one hook.

- `data/resources.ts`: types `Resource { name, description, url, poster? }` and `ResourceCategory { id, title, description, Icon: IconType, items }`, plus `RESOURCE_CATEGORIES` with 8 categories in page order: documentation, tutorials, courses, interview-prep, mock-interviews, community-boards (titled "Communities"), job-boards, additional-tools. The user has replaced and extended the entries with their own picks. To add a link or a section, edit this file only.
- `components/ResourceSection.tsx`: `<section id tabIndex={-1} className="scroll-mt-10 focus:outline-none">` containing an icon, an h2, a description and an auto-fill card grid (`minmax(min(260px,100%),1fr)`).
- `components/ResourceCard.tsx`: the whole card is an `<a target="_blank" rel="noreferrer">` with an arrow icon and `sr-only` "(opens in a new tab)". It shows `poster` as a `<img alt="">` only when one is set. Claude assumed `poster` means a thumbnail or logo; the user hasn't said otherwise.
- `page/Resources.tsx`: `page-container`, h1 header, then a centered row of category **`<button>`s** (deliberately not `<a href="#id">`, because the user doesn't want a hash in the URL).
  - `scrollToSection(id)` runs `scrollIntoView({ behavior: "smooth" })`, or `"auto"` when the user prefers reduced motion. It then calls `section.focus({ preventScroll: true })`.
  - The active button gets `aria-current` and `aria-[current]:` green-tint styling.
- `hooks/useActiveSection.ts`: an IntersectionObserver with `rootMargin "0px 0px -70% 0px"`. The active section is the first, in page order, that overlaps the top 30% of the viewport; the last active one stays highlighted while scrolling through gaps. The effect is keyed on the joined ids.
- The 8 old per-section components (`ResourcesDocumentation.tsx`…) were deleted. **Why:** they were identical except for their data, and the user agreed that data plus a reusable Section/Card was better.

**Design canvas (outside the repo):** "SWE Handbook — Home Page Mockup", slug `d60234b4-c791-42fb-8bb0-051939e5e766`. Holds the original full-page mockup plus Study options A–F and Report card options A–B. The code has since diverged from it (code is the source of truth). The user's own sketches are in `docs/mockups/v1`, `v2`.

## Decisions and their reasons

- **Study Mode draw rules (settled this session, recorded in project-overview):** the box sets _how soon_ a card returns, not _whether_: every unmastered card returns until its 3-answer cap. Next card = weighted random draw (Box 1 ×3, Box 2 ×2, Box 3 ×1), skipping the card just answered unless it's the only one left. **Never describe boxes as "75% / 50% / 25% chance"** (that was wrong; the weights are relative draw rates). **Rejected:** a per-card "points/budget/lives" system and making grades consume extra tries. The user wants one simple rule users don't have to think about, and to keep the 3-try cap.
- **Landing-page wording** for weights is "3× / 2× / 1× / 0×" (relative to a card rated 3), not percentages.
- **Grade colors:** 1 red, 2 orange, 3 light green, 4 green, as tinted panels with a solid badge. Solid bright-green blocks with white text were avoided for contrast.
- **Dark-only theme** (`color-scheme: dark`), with the user's palette kept intact and extra tokens added beside it.
- **Placeholder copy/data** (topic concepts, the 8 extra topics, sample flashcards, report card numbers) is illustrative; the user edits copy freely.
- **No Figma:** design straight to code (plus the canvas for comparing options).
- Earlier decisions still stand: TS pinned to `~6.0`; mock login via the hand-edited `currentUser`; admins get `/unauthorized` on guest and student pages; per-group 404s (`RoleLayout` rejected).

- **Resources navigation:** no URL hash. Smooth scrolling happens via `scrollIntoView`; IntersectionObserver is used only to highlight the active section, because it can't scroll anything (this was explained to the user). Trade-off the user accepted: sections can't be deep-linked.

## Open items

- **Build is broken:** `data/resources.ts` line 13 has `import pic from "../../../../assets/SWEHandbook.svg"`, which is unused. `noUnusedLocals` turns that into TS6133, so `tsc` and `npm run build` fail. It was added by the user and is committed in `c5aa996`. They're probably about to use it as a `poster`; ask them before removing it.
- **Resources, offered but not answered:** while the page smooth-scrolls, the highlight passes through each section on the way (Claude offered to pause the observer until the scroll finishes). Interview Prep and Mock Interviews overlap and could be merged. If `poster` actually means the author, rename it.

- **Contrast bug:** the `LeitnerScalePreview` Mastered badge is `bg-green-100 text-light-0` (white on #20b621 ≈ 2.6:1, fails). The user set it; Claude suggested `text-dark-200` (≈7:1). Not yet answered.
- **Shimmer comment** in `index.css` says the sweep is ~1.2s; with the user's 4s cycle it's ~0.8s.
- **Copy:** Study checklist has a typo, "accomodate". The canvas mockups still show old "75%" wording (canvas only).
- The `NavItem` type can't style "Login" as an outlined button (needs an optional field; the user's call). Footer icons aren't links. `SWEHandbook.svg` is unused (delete or keep is the user's call).
- Older suggestions not acted on (don't push): inconsistent folders (`features/auth/pages/` vs `features/guest/home/page/`); two auth locations (`src/auth/` vs `src/features/auth/`); nav bars might belong next to layouts; optional `"typecheck"` npm script; README still calls `UserCardProgress` "average recorded progress".
- Nothing has been checked in a browser by Claude (animations, carousel loop point, layout at phone widths). The user tests manually.

## Working with this user

- **Learning project:** explain the "why" briefly (they asked about TS errors, probability math, etc.).
- **The user edits files constantly, between turns and even mid-task** (copy, colors, timings, structure). Always re-read a file right before editing; if an Edit fails, re-read and retry with small edits. Treat their changes as intended; point out problems rather than reverting.
- **When their code has a bug, keep their design and make the minimal fix**, explaining what was wrong (e.g. `switch (selected.value:number)` → `switch (selected)`).
- **The user owns structure and product decisions:** suggest, don't impose. For domain/rule questions, lay out options with a recommendation and let them choose.
- **Design work:** they like seeing options as mockups on the canvas, then picking one to build. They often supply their own mockup images and welcome theme and wording improvements.
- They welcome being told when their idea has a flaw (e.g. the Leitner probability question).
- **Verify every change** with `npx tsc`, `npm run lint`, `npm run build` from `client/`, and say plainly that browser behavior wasn't checked.
- Commits: the user commits themselves; don't commit unless asked.

## Verification status

At the time of writing (2026-12-05), `npm run lint` passes, but **`npx tsc -b` fails**, and so does `npm run build`, which runs it first. The only error is the unused `pic` import in `resources.ts` (see Open items). Before that import was added, tsc, lint and build all passed with the Resources work in place.

---

<!-- Archived by /refresh on 2026-12-06 22:53 -->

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

---

<!-- Archived by /refresh on 2026-12-07 01:56 -->

# Session Recap

_Last updated: 2026-12-06_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands, testing) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md).

## Where things stand

Phase 1–2 frontend, against mock data: guest **Home**, **Resources** and **Study** (set picker + Leitner session + summary) are built. `server/` is empty. Last commit `e329b21`; **everything below from this session is uncommitted** (the user commits themselves).

**This session was a code walkthrough, not feature work.** The user let Claude build the Study feature autonomously last time and lost track of the codebase, so they're now reading the code file by file with Claude. Covered so far, all on the Home page: `HomePageHero`, `HeroFlashcard`, `HomePageMission`, `FeatureIntro` (+ `HomePageStudy`), `LeitnerScalePreview`. Several refactors and design changes came out of it (below).

**Next: continue the walkthrough with [HomePageTest.tsx](../../client/src/features/guest/home/components/HomePageTest.tsx), together with `TestPreview` and the `useLoopingCountdown` hook** (`features/guest/home/hooks/useLoopingCountdown.ts`), the first custom hook. Then `HomePageDashboard` + `ReportCardPreview`, `HomePageResources`, `HomePageCTA`, then the Resources page (`data/resources.ts` → `ResourceSection`/`ResourceCard` → `useActiveSection`), then the Study feature in this order: `types.ts` + `mockStudyData.ts` → `Study.tsx`/`SubjectSidebar`/`SetCard` → `StudySessionPage` + `useStudySession` → `leitner.ts` + `grades.ts` → `StudyCard`/`GradePanel`/`SessionStats`/`SessionSummary`. Skip routing/auth/guards and `HomePage.tsx`/`index.css` basics: the user set those up and knows them.

**Walkthrough format that works:** one file per message; explain with short code excerpts and numbered points (what it does, why, the React/TS concept, how data flows); flag small issues found; end with 1–2 "Check" questions; grade the user's answers next message (say plainly when an answer is half-right and why). The user often asks for changes mid-walkthrough: make them, verify, then continue.

## Code architecture (as built)

All paths under `client/src/`. Routing/auth/guards/layouts unchanged; see history.md.

**Home (`features/guest/home/components/`)**, changed this session:

- `Eyebrow.tsx` (new): the green pill label with the pulsing dot (was `GlowDot.tsx`, now **deleted**). Props `children`, `className` (parent passes margin: Hero `mb-5`, Mission `mb-2`, FeatureIntro `mb-3`).
- `CheckList.tsx` (new, default export): extracted from `FeatureIntro.tsx`; imported by `HomePageStudy`, `HomePageTest`, `HomePageDashboard`.
- `FeatureIntro.tsx`: eyebrow (uppercased) + heading (`as: Heading = "h3"`, Resources passes `as="h2"`) + `children`.
- `HeroFlashcard.tsx`: floats (`motion-safe:animate-float`) and pauses **only on hover** (focus-within pause removed at user's request). The Reveal button has an always-present `outline-2 outline-offset-2` whose color is `outline-transparent`, or `outline-green-0` when `revealed`, on `group-hover` (wrapper is `group`), or on `focus-visible`; `transition-colors duration-300 ease-in-out` fades it. `group-focus-within` was removed because mouse focus kept the ring on after clicking "Show Question".
- `LeitnerScalePreview.tsx`: rebuilt from user mockup `docs/mockups/revisions/Home_Study.png`. Panel title `<p>` "Grade yourself on how well you know the answer"; one-column `<ol>` built from `GRADE_OPTIONS` (no local data): badge (`fillClass` + `text-dark-200`, size-11), description (sr-only "Grade N:" prefix), effect in `numberClass` color. Row tint = `chipClass`; grade 4 adds `motion-safe:animate-pulse-glow`. **No grade names (Don't Know/Shaky…) and no weights/card slots** (user removed both). Footer: "You get {MAX_ANSWERS} tries to master a card before it gets retired." (user's wording).
- `HomePageStudy.tsx`: left text restored to the user's three paragraphs (Leitner intro; rate 1–4; struggle → sooner); preview `flex-[1_1_400px]`.
- `HomePageMission.tsx`: hover pause on marquee rows was removed by the user on purpose; comments revised by the user.

**Study (`features/study/`)**, changed this session:

- `grades.ts` `GradeOption`: `effect` is now "Returns for review soonest" / "…sooner" / "…later" / "Leaves the deck" (shared by Study and the landing preview). New field `effectHoverClass` per grade (`group-enabled:group-hover:text-X group-enabled:group-focus-visible:text-X`; X = red-0, orange-0, green-0, green-100). Other fields: `label`, `description`, `outcome`, `numberClass`, `fillClass`, `chipClass`, `hoverClass`.
- `components/GradePanel.tsx`: button is a `group`. Number is a solid badge (`size-8 rounded-lg`, `fillClass`, `text-dark-200`). From `sm` up: one column, description with the effect on the line below; effect is `text-muted-200`, turning to `effectHoverClass` on hover/keyboard focus once enabled. Phones: 2×2 grid with one-word labels (unchanged). `aria-label` = "Grade N: {description}. {effect}".

Rest of Study (leitner.ts, useStudySession, StudyCard, SessionStats, SessionSummary, tests) unchanged from the previous recap; see history.md for details.

## Decisions and their reasons

- **Leitner constants stay in `features/study/leitner/leitner.ts`** (`BOX_WEIGHTS`, `MAX_ANSWERS`) and are imported where needed. A global `utils/constants.ts` was proposed by the user and declined after discussion: keeps rules next to the code and tests that use them; avoids a junk drawer. `utils/` is for domain-free helpers only (the folder exists, empty).
- **One source for grade wording/colors**: `grades.ts`. The landing preview reads from it, so it can't drift from the app.
- **Landing preview copy**: "Comes back"/"N× as likely"/weight slots were all dropped as too complicated; the user's simplified one-column mockup won. Effect wording "Soonest/Sooner/Later" ("Soon" for grade 3 rejected: implies fast; "Retired" avoided for mastered cards).
- **Study effect line muted, not hover-only**: hover doesn't exist on tablets (effect shows from `sm`), and appearing text would shift rows. On hover it takes the badge hue in the readable shade (`red-100`/`orange-100` fail contrast as small text).
- **Hero/Mission keep their own headings**; only the pill was shared (`Eyebrow`). Making `FeatureIntro` configurable for h1/centered was rejected as harder to read.
- **Mastered badge contrast fixed**: `text-dark-200` (was white on green-100, ~2.6:1).
- Earlier decisions still stand (see history.md): dark-only theme; grade colors 1 red / 2 orange / 3 light green / 4 green; browse is signed-in only; set cap 25; never show boxes; "retired" wording; rules in plain TS; session page scrolls normally; no URL hashes; TS pinned ~6.0; per-group 404s.

## Open items

- **8 Study tests fail** (`Study.test.tsx` 1, `StudySessionPage.test.tsx` 7). Cause: the user's commit `e329b21` reworded the Study UI and the tests still look for old text ("4 of 4 cards left", "Session complete" heading, "Time studied", "Cards improved"). Not caused by this session's changes (verified with stash). Plan agreed: update them when the walkthrough reaches those files, so the user sees what each test checks (offered to fix earlier; user didn't ask).
- **Not checked in a browser by Claude**: all of this session's visual changes (Eyebrow spacing, preview panel, GradePanel badge/muted effect, hero ring fade). The user tests manually.
- `docs/mockups/v2/*.png` were deleted by the user and `docs/mockups/revisions/` added (uncommitted); treat as intentional.
- Older, still open: shimmer comment in `index.css` says ~1.2s (actual ~0.8s); `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; Study summary with two review cards leaves an empty third; fade hint for scrollable areas; README has a stale description of `UserCardProgress`.
- Older suggestions not acted on (don't push): folder naming (`features/auth/pages` vs `page`), two auth locations.
- Phase 3 groundwork: `createSession(ids, startingBoxes)` accepts boxes; definition of starting boxes to confirm with the user (most recent grade across all tests vs latest test of that set).

## Working with this user

- **New working mode (also in Claude memory)**: Claude writes the code, but the user approves each decision and reads code in small slices. No long autonomous runs across a feature. Propose → wait for OK → build one file/layer → explain → pause.
- Learning project: they want to understand everything and to be able to explain it (e.g. in interviews ). Writing some backend SQL themselves was suggested.
- Estimates given: rest of walkthrough ~2–3 h of Study plus remaining Home/Resources; project in this mode ~5–7 weeks at 3–4 h/day.
- They edit files constantly, including mid-task (copy, sizes, comments). Re-read before editing; treat their changes as intended.
- They iterate visually with mockups (`docs/mockups/revisions/`); implement them, and say plainly when part of a mockup has a problem (e.g. "soon" wording).
- When asked "what do you think / you decide", give a recommendation with reasons and implement it.
- When an instruction is ambiguous, pick the most consistent reading, do it, and state the interpretation so they can correct it.
- Verify every change with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`); say plainly that nothing was checked in a browser. Run Prettier on files Claude rewrites.
- They commit themselves; don't commit unless asked.

## Verification status

At the time of writing (2026-12-06, uncommitted changes on top of `e329b21`): `npx tsc -p .` passes, `npm run lint` passes, `npm run build` passes, `npm test`: 471 passed, 8 failed (the stale-wording Study tests above).


---

<!-- Archived by /refresh on 2026-12-07 12:03 -->

# Session Recap

_Last updated: 2026-12-07_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands, testing) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md).

## Where things stand

Phase 1–2 frontend, against mock data: guest **Home**, **Resources** and **Study** (set picker + Leitner session + summary) are built. `server/` is empty. Last commit `0757ffd` (the user's); working tree clean at the time of writing.

**We are in a code walkthrough, not feature work.** The user let Claude build Study autonomously earlier and lost track of the code, so they're reading it file by file with Claude. **Done:** the whole Home page (Hero, HeroFlashcard, Mission, FeatureIntro/Study, LeitnerScalePreview, Test + `useLoopingCountdown`, Dashboard + ReportCardPreview, Resources teaser, CTA) and the whole Resources page (`resources.ts`, `ResourceSection`, `ResourceCard`, `Resources.tsx`).

**Next: the Study feature, in this order:** `types.ts` + `mockStudyData.ts` → `Study.tsx`/`SubjectSidebar`/`SetCard` → `StudySessionPage` + `useStudySession` → `leitner.ts` + `grades.ts` → `StudyCard`/`GradePanel`/`SessionStats`/`SessionSummary`. Fix the stale Study tests when reaching those files (see Open items). Skip routing/auth/guards and `HomePage.tsx`/`index.css` basics: the user set those up.

**Walkthrough format that works:** one file (or a tightly coupled pair) per message; numbered sections with short code excerpts (what it does, why, the React/TS/CSS concept, how data flows); an "Issues I found (no changes made)" list; end with 2 "Check" questions. Next message: grade the answers plainly (Correct / Half right / Not quite, and why, with the precise answer). Vague answers like "unpredictable behavior" get pushed to the concrete outcome. If a check question turns out flawed (it happened twice: `.sort()` copy, `poster` TS check), admit it. The user often asks for changes mid-walkthrough: make them, verify, then continue. They sometimes skip answering checks; don't nag.

## Code architecture (as built)

All paths under `client/src/`. Routing/auth/guards/layouts unchanged; see history.md.

**Home (`features/guest/home/components/`)**, changed this session:

- `HomePageTest.tsx` → `TestPreview` maps over **`GRADE_OPTIONS`** (from `features/study/grades.ts`); local `SCALE` deleted. Uses `numberClass`, `description`, `hoverClass`, and `chipClass` for the selected button. The label `<span>` has its own `text-light-0` so `chipClass`'s text color doesn't tint it (commented). `selected` is `useState<Grade | null>`. The feedback `switch` and its variable `grade` were kept as is (user declined renaming to `feedback`).
- `hooks/useLoopingCountdown.ts` (unchanged): `useState(duration)` + `setInterval` in `useEffect([duration, running])`, functional updater, `clearInterval` cleanup. `main.tsx` uses `<StrictMode>`.
- `ReportCardPreview.tsx`: data is `SETS` (was `DOMAINS`; scores 93/72/57/39); `OVERALL_AVERAGE = Math.round(SETS.reduce((sum, set) => sum + set.score, 0) / SETS.length)` (= 65, orange). `scoreTone` has **5 bands** returning `{ bar, stroke }` with the same token for both: ≥90 `green-100`, ≥70 `green-0`, ≥60 `orange-100`, ≥40 `red-0`, <40 `red-100`. `DomainTile` → `SetTile`, labels "Strongest Set"/"Weakest Set", aria-label says "set". Donut has no border (added then removed at user's request).
- `HomePageResources.tsx`: cards come from `RESOURCE_CATEGORIES` (`features/guest/resources/data/resources.ts`): `FEATURED_IDS = ["documentation", "interview-prep", "job-boards"]`, `filter` keeps data order, key = `id`. Paragraph copy rewritten by the user.
- `HomePageCTA.tsx`: user changed button text to sentence case ("Create an account now"); same in Hero ("Start studying for free") and Study ("Start studying now").

**Resources (`features/guest/resources/`)**:

- `data/resources.ts`: `Resource` = `{ name, description, url }` (**`poster` removed**: user doesn't plan to use it); `ResourceCategory` = `{ id, title, description, Icon: IconType, items }`; 8 categories, 45 links, no duplicate URLs.
- `components/ResourceCard.tsx`: whole card is `<a target="_blank" rel="noreferrer">` with sr-only "(opens in a new tab)". Now has `focus-visible:outline-2 outline-offset-2 outline-green-0` and the arrow gets `group-focus-visible:text-green-100`.
- `components/ResourceSection.tsx`: `<section id tabIndex={-1} aria-labelledby scroll-mt-10>`, h2 heading, `auto-fill` grid (deliberately not `auto-fit`, so short sections keep normal card width).
- `page/Resources.tsx`: jump menu of `<button>`s calling `scrollToSection(id)` (scrollIntoView honoring reduced motion + `focus({ preventScroll: true })`). Buttons: hover style + green focus ring; **no active state**. **`hooks/useActiveSection.ts` deleted** (folder gone).

**Study**: unchanged since last recap except the user's `GradePanel` grid gap (`gap-3`) and `SessionSummary` "Create an account" wording. See history.md for details of `grades.ts`, `GradePanel`, `leitner.ts`, `useStudySession`, etc.

## Decisions and their reasons

- **`grades.ts` is the one source for grade wording/colors**, now also for the Home Test demo (it had drifted: amber vs orange).
- **`resources.ts` is the one source for resource categories**, including the Home teaser (Tutorials & Courses merged card replaced by Interview Prep, user's choice).
- **Resources jump menu stays a plain jump list**: the menu isn't sticky, so the active-section highlight was never visible. User chose removing the hook over a sticky menu (rejected: sticky menu, would wrap to 2–3 rows on phones). Don't re-propose.
- **Report card**: "set" not "domain" everywhere (matches subject → set model). Score colors follow the grade palette; "dark red" = `red-100`, not `red-200` (`#7b0404` is nearly invisible on the dark track). Donut border rejected by the user.
- Earlier decisions still stand (see history.md): Leitner constants stay in `leitner.ts` (global `utils/constants.ts` declined); Hero/Mission keep their own headings (only `Eyebrow` shared); dark-only theme; grade colors 1 red / 2 orange / 3 light green / 4 green; browse signed-in only; never show boxes; "retired" wording; no URL hashes; per-group 404s.

## Open items

- **9 Study tests fail** (stale wording): `Study.test.tsx` 1 and `StudySessionPage.test.tsx` 7 look for old text from commit `e329b21` ("5 of 5 cards left", "Session complete", "Time studied", "Cards improved"…); plus 1 new: "shows guests the sign-up panel" looks for "Create an Account" (user changed it to "Create an account"). Plan: update them when the walkthrough reaches those files, so the user sees what each test checks.
- **Shimmer keyframe** in `index.css`: user set the end to `skewX(-30deg)` but `0%` is still `-20deg`, so the band changes tilt mid-sweep. Pointed out; user hasn't answered. The comment's wrong "1.2s" was removed by the user.
- Not acted on (user didn't ask): `ReportCardPreview` header has a single-child `flex justify-between` wrapper; `gap-16` (Dashboard) vs `gap-15` (Test); "Login" vs "Log in" button text; `formatTime` in HomePageTest assumes <60s; no test for `useLoopingCountdown` (offered); HomePageResources cards look clickable but aren't.
- For real Test Mode later: timer should use a deadline (`Date.now() + 30_000`), not `setInterval` counting; auto-grade 1 exactly once at zero.
- Older, still open: `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; Study summary with two review cards leaves an empty third; fade hint for scrollable areas; README has a stale description of `UserCardProgress`.
- Phase 3 groundwork: `createSession(ids, startingBoxes)` accepts boxes; definition of starting boxes to confirm with the user (most recent grade across all tests vs latest test of that set).
- Not checked in a browser by Claude: everything visual from this session (Test demo colors/tint, report card bands, resource card + menu focus rings).

## Working with this user

- **Working mode (also in Claude memory)**: Claude writes the code, but the user approves each decision and reads code in small slices. Propose → wait for OK → build → explain → pause. When the user gives explicit change requests mid-walkthrough, just do them.
- Learning project: they want to understand everything and explain it (interviews).
- They edit files constantly, including mid-task (copy, sizes, comments, sentence-case labels). Re-read before editing; treat their changes as intended.
- They iterate visually with mockups (`docs/mockups/revisions/`); say plainly when part of a mockup has a problem.
- When asked "what do you think / you decide", recommend with reasons and implement. When ambiguous, pick the most consistent reading, do it, and state the interpretation.
- Verify every change with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`); say plainly nothing was checked in a browser. Run Prettier on files Claude edits.
- They commit themselves; Claude may draft commit messages on request (their style: one past-tense paragraph, no subject line). Don't commit unless asked.

## Verification status

At the time of writing (2026-12-07, clean tree at `0757ffd`): `npx tsc -p .` passes, `npm run lint` passes, `npm run build` passes, `npm test`: 470 passed, 9 failed (the stale-wording Study tests above).


---

<!-- Archived by /refresh on 2026-12-07 17:03 -->

# Session Recap

_Last updated: 2026-12-07_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands, testing) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md).

## Where things stand

Phase 1–2 frontend, against mock data: guest **Home**, **Resources** and **Study** (set picker + Leitner session + summary) are built. `server/` is empty. Last commit `0757ffd`; uncommitted: the user's two Home tweaks, Claude's Study test fixes, and the new `.claude/teach/` folder (see below).

**We are in a code walkthrough, not feature work**, now run through the user's global **`/teach` skill** (built this session). Home and Resources are done; **next is the Study feature**, in the order listed in [.claude/teach/progress.md](../teach/progress.md) (`types.ts` + `mockStudyData.ts` first). That file is the source of truth for walkthrough progress in this project; don't duplicate it here.

## The /teach skill (built this session)

- Installed globally at `~/.claude/skills/teach/SKILL.md` (drafted in the session scratchpad, approved, then copied). `disable-model-invocation: true`: only the user starts it by typing `/teach`. Never start it yourself.
- **Not tied to this project.** Two files:
  - `~/.claude/teach/profile.md`: global learner profile (Goals, Strengths, Weaknesses, Review queue with Leitner-style boxes 1–3, Session log). Concepts are recorded generally, tagged with project + date.
  - `<repo>/.claude/teach/progress.md`: per-project record (Covered, optional Plan, Notes). Here it holds Home/Resources as covered and the Study plan.
- **The user picks the scope.** `/teach <file | folder | feature in words | concept>`. Bare `/teach` suggests 3–4 options (unfinished here, uncovered code esp. Claude-written, weaknesses paired with code here, junior-role gaps) and waits. Modes: `quiz`, `review`, `interview` (mock interview, graded at end), `exercise` (user writes code, Claude reviews like a PR, hints not solutions), `story` (pitches, resume bullets, STAR; honest about Claude's part), `progress`.
- Step format: predict-first question → numbered sections (what / why + rejected alternative / concept + official docs link / how it connects) → "Issues I found (no changes made)" → 2–4 glossary terms → **4–5 labeled check questions** (Explain, Why/trade-off, What if, Connect, Write it). Grading: Correct / Half right / Not quite; hint before answer on "I don't know"; skipped ≠ wrong.
- User rejected nothing, but chose one skill with arguments (not separate `/quiz`, `/interview` skills) by accepting the recommendation.
- Profile seeded honestly: no strengths yet (old walkthroughs didn't record per-concept results); one weakness: vague "what breaks if…" answers ("unpredictable behavior") instead of the concrete outcome. The two flawed check questions (`.sort()` copy, `poster` TS check) were Claude's errors, not recorded against the user.

## Code architecture (as built)

All paths under `client/src/`. Routing/auth/guards/layouts unchanged; see history.md for Study internals (`leitner.ts`, `useStudySession`, `grades.ts`, components).

**Changed this session:**

- **Study tests fixed** (`features/study/page/Study.test.tsx`, `StudySessionPage.test.tsx`): wording updated to the current UI: "N of N cards remaining", "Session Complete", "Time Studied" / "Time Per Answer" / "Cards Improved", "Review These Next", "Create an account"; one test renamed to "counts 'Mastered in N Tries' and 'Cards Improved'". Two `queryBy… not.toBeInTheDocument()` checks ("Review These Next" when all mastered; "Create an account" for students) had been **passing vacuously** due to stale text; now real. Not Prettier-formatted (the files weren't before; formatting would rewrite every long line).
- **User's own edits (uncommitted, intended):** `HomePageTest.tsx` section gets `gap-16` on the inner flex (plus a stray trailing space in the `<section>` className); `ReportCardPreview.tsx` scores now 94 / 75 / 39 / 58 (not in score order; fine, since strongest/weakest/review use a sorted copy). Overall average = 67 (orange band).

- **2026-12-07, during the walkthrough:** `features/study/grades.ts` now keys options by grade (`GRADES: Record<Grade, GradeOption>`; `GRADE_OPTIONS = Object.values(GRADES)`; `gradeOption` looks up by key). Grade 2 uses new `orange-tint` / `orange-edge` tokens in `index.css` (same look as the old `orange-200/10` and `/50` on `surface-100`; not checked in a browser). `StudyCard.tsx`: question gets a `useId` id; article `aria-labelledby` it and the Reveal button `aria-describedby` it (new questions are read on focus); user removed the stale autoFocus/key comments in `StudyCard`/`StudySessionPage`. `GradePanel.tsx`: grade buttons have no `aria-label` (name = sr-only "Grade N:" + the visible label/wording for the screen size); heading id via `useId`. Reveal button: green ring on hover/focus and while revealed. `SessionStats.tsx`: pluralized remaining line, `useId` heading, stray `{" "}` removed. `SessionSummary.tsx`: Report Card bar uses exact widths (text still rounded); heading ids via `useId`. New `components/ui/buttonStyles.ts` (`buttonClass(variant)`: primary / secondary / reveal) used by `ButtonLink`, the summary's restart button, and both Reveal buttons (StudyCard, HeroFlashcard). Summary footer link is now "Return to {subject}" (passes `StudyLocationState`; new `subject` prop); "Cards Improved" hint = "Last grade higher than the first"; review text reads `MAX_ANSWERS`. `useStudySession.ts` got a comment that `startedAt` starting at mount is intended. tsc, lint, build pass; 479 tests pass.

## Decisions and their reasons

- **`/teach` is a skill, not an agent**: subagents run in their own context and return one report, so they can't do the question → answer → grading loop; a skill runs in the main conversation.
- **Global learner profile + per-project record**: the user wants their strengths/weaknesses tracked as a developer across future projects, and is fine with per-project tracking too.
- **User owns the scope**: bare `/teach` suggests, never auto-continues.
- Earlier decisions still stand (see history.md): `grades.ts` is the one source for grade wording/colors; `resources.ts` for resource categories; Resources jump menu stays a plain list (no sticky menu, no active highlight; don't re-propose); report card says "set", grade-palette score bands, no donut border; Leitner constants stay in `leitner.ts`; dark-only theme; never show boxes; "retired" wording; no URL hashes; per-group 404s.

## Open items

- **To-do (user asked):** `useStudySession.ts`: extract a `newSession()` helper for the duplicated start code; add hook tests. See `.claude/teach/progress.md` Notes.

- **To-do (user asked):** make the Study reveal state robust to restarts (key `StudySession` by a restart counter instead of clearing `shownTurn`/`seenTurn` by hand). See `.claude/teach/progress.md` Notes.

- **Planned after the Study walkthrough:** nested Study URLs `/study/:subjectId` + `/study/:subjectId/:setId` (drops `StudyLocationState`); unknown or mismatched set throws a 404 to a centralized error handler (to be built) that renders not-found + link back. Details in `.claude/teach/progress.md` Notes.
- **Also planned after the walkthrough, with the URL change (decided):** set overview page at `/study/:subjectId/:setId`; session moves to `/study/:subjectId/:setId/session`. Students browse all questions; guests see the first 3 cards blurred + sign-up. Sidebar links and Browse go to the overview; SetCard's Study button goes straight to the session. Details in `.claude/teach/progress.md` Notes.

- `recap.md` walkthrough details now live in `.claude/teach/progress.md`; keep the recap to a pointer.
- **Shimmer keyframe** in `index.css`: end is `skewX(-30deg)` but `0%` is `-20deg`, so the band changes tilt mid-sweep. Pointed out; user hasn't answered.
- Not acted on (user didn't ask): `ReportCardPreview` header has a single-child `flex justify-between` wrapper; `gap-16` (Dashboard, and now Test) vs `gap-15` elsewhere; "Login" vs "Log in"; `formatTime` in HomePageTest assumes <60s; no test for `useLoopingCountdown`; HomePageResources cards look clickable but aren't; stray trailing space in HomePageTest className.
- For real Test Mode later: timer should use a deadline (`Date.now() + 30_000`), not `setInterval` counting; auto-grade 1 exactly once at zero.
- Older, still open: `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; Study summary with two review cards leaves an empty third; fade hint for scrollable areas; README has a stale description of `UserCardProgress`.
- Phase 3 groundwork: `createSession(ids, startingBoxes)` accepts boxes; definition of starting boxes to confirm with the user (most recent grade across all tests vs latest test of that set).
- Not checked in a browser by Claude: the earlier visual changes (Test demo colors/tint, report card bands, resource focus rings) and the user's new `gap-16`.

## Working with this user

- **Working mode (also in Claude memory)**: Claude writes the code, but the user approves each decision and reads code in small slices. Propose → wait for OK → build → explain → pause. When the user gives explicit change requests, just do them.
- Learning project aimed at junior developer interviews: they want to understand and explain everything. Walkthroughs go through `/teach` now.
- They edit files constantly, including mid-task. Re-read before editing; treat their changes as intended.
- They iterate visually with mockups (`docs/mockups/revisions/`); say plainly when part of a mockup has a problem.
- When asked "what do you think / you decide", recommend with reasons and implement. When ambiguous, pick the most consistent reading, do it, and state the interpretation.
- Verify every change with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`); say plainly nothing was checked in a browser. Run Prettier on files Claude rewrites (not on files that weren't formatted before).
- They commit themselves; Claude may draft commit messages on request (their style: one past-tense paragraph, no subject line). Don't commit unless asked.

## Verification status

At the time of writing (2026-12-07, uncommitted changes listed above): `npx tsc -p .` passes, `npm run lint` passes, `npm run build` passes, `npm test`: **479 passed, 0 failed**.


---

<!-- Archived by /refresh on 2026-12-07 23:08 -->

# Session Recap

_Last updated: 2026-12-07_

Stable project facts and domain rules (Study/Leitner, Test Mode, stack, commands, testing) are in [project-overview.md](project-overview.md). This file covers what's built, why, and what's open. Older recaps are archived in [history.md](history.md). Walkthrough progress and detailed notes live in [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 1–2 frontend against mock data: guest **Home**, **Resources** and **Study** (set picker + Leitner session + summary) are built; `server/` is empty. Last commit `0757ffd`; **everything from this session is uncommitted** (16 files + new `client/src/components/ui/buttonStyles.ts` + `.claude/teach/`). The user commits themselves.

The `/teach` walkthrough of the **Study feature is complete** (all 11 steps; Home and Resources were done earlier). During it the user asked for many small fixes, all done (see "Code architecture").

**Next session starts with the to-do list below** ("Next session: to-do list"), working through it item by item. The user approves each decision and reads code in small slices, as usual.

## Next session: to-do list (from the walkthrough)

Agreed with the user; details in `.claude/teach/progress.md` Notes. Suggested order, since the first two are built together:

1. **Nested Study URLs** (decided): `/study/:subjectId` (replaces `StudyLocationState` router state, used today by the session back link and the summary's "Return to {subject}" link) and `/study/:subjectId/:setId`. Unknown set, or a set from a different subject, **throws a 404 to a centralized error handler** (route `errorElement` + loader; to be built): renders "not found" plus a link back to subjects. No hardcoded redirects. The app uses `createBrowserRouter` (`router/AppRouter.tsx`), so loaders/`errorElement`/`isRouteErrorResponse` are available; throw a 404 response, not a plain `Error`. Also fixes `Study.tsx`'s doubled id guards (`.some` + `?? SUBJECTS[0]`), which the user chose not to fix separately.
2. **Set overview page** (decided), built with item 1: overview at `/study/:subjectId/:setId`, session moves to `/study/:subjectId/:setId/session`. Shows title, description, question count, question list (students browse it), "Start studying". Guests see only the **first 3 cards, blurred**, behind a sign-up prompt (with a backend, the API sends guests only that sample). Sidebar set links and the Browse button go to the overview; **SetCard's Study button goes straight to the session**. Students currently have no Browse link at all; this gives them one.
3. **Restart-safe reveal state**: `StudySessionPage.tsx` keeps reveal state as `shownTurn`/`seenTurn` and `handleRestart` clears them by hand because turns restart at 0. Recommended: a `run` counter bumped on restart, used in `StudySession`'s key (`${set.id}-${run}`), so restart remounts with fresh state. Decide with item 4.
4. **`newSession()` helper** in `useStudySession.ts` for the duplicated `startSession(cards.map((c) => c.id), Math.random)` (initializer + `restart`). Item 3 would remove `restart`'s copy entirely.
5. **Hook tests for `useStudySession`** (e.g. `endedAt` set on the final answer, `restart` resets everything). The user hasn't learned testing yet and wants to after this project, so Claude writes these (or they become a later `/teach exercise`).

Smaller leftovers noted in the walkthrough, not yet requested: `REVIEW_COLUMNS` comment says `justify-between` but the code uses `sm:justify-evenly`; `byTry` in `SessionSummary` hardcodes 3 tiles (tied to `MAX_ANSWERS`); `countCards` test in `mockStudyData.test.ts` is tautological; `grades.ts` entries store the grade twice (key and `value`); `grades.ts` lives in `features/study/` but Home imports it (shared folder later?); `progress.boxes` is computed but unused (revisit in Phase 3).

## Code architecture (as built)

All paths under `client/src/`. Routing/auth/guards/layouts unchanged; Study internals are described in history.md and walked through in `.claude/teach/progress.md`.

**Changed this session (all uncommitted, all verified):**

- **`components/ui/buttonStyles.ts` (new):** `buttonClass(variant, className)` with variants `primary` / `secondary` / `reveal`. Each variant owns its text size and padding so no two classes fight over a property. Used by `ButtonLink` (now just `Link` + `buttonClass`, variants primary/secondary), the summary's "Study This Set Again" `<button>`, and both Reveal buttons (`StudyCard`, `HeroFlashcard`). Resources pill buttons and grade buttons keep their own styles.
- **`features/study/grades.ts`:** options keyed by grade (`GRADES: Record<Grade, GradeOption>`, not exported); `GRADE_OPTIONS = Object.values(GRADES)` keeps the array; `gradeOption` looks up by key. Grade 2 uses new `orange-tint` (#251c15) / `orange-edge` (#693611) tokens in `index.css`, computed from the old `orange-200/10` and `/50` over `surface-100`.
- **`StudyCard.tsx`:** question `<p>` has a `useId` id; the `<article>` is `aria-labelledby` it (was `aria-label="Flashcard"`), and the Reveal button is `aria-describedby` it, so a new question is read when focus lands on Reveal (the live region can't announce it: it mounts with the question inside). Reveal button: green ring on hover and keyboard focus, kept while the answer is shown.
- **`GradePanel.tsx`:** grade buttons have no `aria-label`; the name comes from visible text (sr-only "Grade N:" + the phone label or desktop wording), so it always contains what's on screen (WCAG Label in Name). `{" "}` text nodes keep the parts apart in the name. Heading id via `useId`.
- **`SessionStats.tsx`:** "N of N card(s) remaining" pluralized via `cards()`; heading id via `useId`; stray `{" "}` in the `<ul>` removed.
- **`SessionSummary.tsx`:** Report Card bar widths use exact shares (`exactShare`), text still rounds, so the bar always fills; all heading ids via `useId`; "Cards Improved" hint is "Last grade higher than the first"; review text reads `MAX_ANSWERS`; footer link "Choose Another Set" became **"Return to {subject}"**, passing `StudyLocationState` (new `subject` prop from `StudySession`). Test renamed to match.
- **`useStudySession.ts`:** comment that `startedAt` starting at mount is intended.
- **User's own edits (intended):** removed the stale `autoFocus` comment in `StudyCard` and the `key` comment in `StudySessionPage`; earlier, Home tweaks in `HomePageTest.tsx` (`gap-16`) and `ReportCardPreview.tsx` (scores 94 / 75 / 39 / 58).
- **Study tests** (`Study.test.tsx`, `StudySessionPage.test.tsx`) were updated to current wording earlier in the session; two absence checks had been passing vacuously.

## Decisions and their reasons

- **Nested resource URLs, not router state** for subject/set: linkable, refresh-safe, and drops `StudyLocationState`. Nested chosen over typed segments (`/study/subjects/…`). Errors go to a central handler instead of redirects.
- **Session URL is `/session` under the set**: a noun, so still resource-based; Back from a session returns to the overview.
- **Guest browse preview = first 3 cards, blurred**: a sign-up nudge, not access control (guests can see every card by studying). CSS never protects data; the API must send guests only the sample.
- **Keep the frontend content types nested** (Subject → sets → cards). The user's MongoDB-style parent reference (`subjectId` on sets) was discussed; deferred to the API phase, where sets get `subject_id` from the table for free.
- **`answers: session.turn` stays**; "improved" stays defined as last grade > first grade.
- **`useMemo` for `cardsById`**: unnecessary at ≤25 cards but harmless; left as is.
- **Mastered = "box 4" in the user's mental model**: in code a mastered card keeps its old box. Decide what to persist in Phase 3.
- `/teach` walkthrough format for this project: **2 check questions per step** (user's request); no "write a test" questions until the user learns testing.
- Earlier decisions still stand (see history.md): `grades.ts` is the one source for grade wording/colors; `resources.ts` for resource categories; Resources jump menu stays a plain list (don't re-propose a sticky menu or active highlight); report card says "set", grade-palette score bands, no donut border; Leitner constants stay in `leitner.ts`; dark-only theme; never show boxes; "retired" wording; no URL hashes; per-group 404s; `/teach` is a skill with a global profile (`~/.claude/teach/profile.md`) + per-project record.

## Open items

- **`/refresh` skill cost** (`.claude/skills/refresh/SKILL.md`): /usage flagged it at 14%. Claude proposed four changes, **user hasn't answered**; nothing edited: (1) `model: sonnet` in frontmatter (biggest saving; recap written by Sonnet), (2) read context files in one Bash call, (3) Step 2 uses `git status --short`, reuses tsc/lint/test results from the session if they ran after the last code change, else runs `tsc && lint && npm test | tail` in one call, skips `npm run build`, (4) archive + `tail -3` verification in one command. The user asked to see each change before it's made.
- **Not checked in a browser or screen reader** by Claude: everything from this session (button styles refactor, orange tokens, Reveal ring, grade button names, live region/describedby, summary bar) and earlier visual changes (Test demo colors, report card bands, resource focus rings, `gap-16`). Worth a quick look before committing.
- **Shimmer keyframe** in `index.css`: `0%` is `skewX(-20deg)` but the end is `-30deg`, so the band changes tilt mid-sweep. Pointed out earlier; user hasn't answered.
- Not acted on (user didn't ask): `ReportCardPreview` header has a single-child `flex justify-between` wrapper; `gap-16` vs `gap-15`; "Login" vs "Log in"; `formatTime` in HomePageTest assumes <60s; no test for `useLoopingCountdown`; HomePageResources cards look clickable but aren't; stray trailing space in HomePageTest className.
- For real Test Mode later: timer should use a deadline (`Date.now() + 30_000`), not `setInterval` counting; auto-grade 1 exactly once at zero.
- Older, still open: `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; fade hint for scrollable areas; README has a stale description of `UserCardProgress`. The "two review cards leave an empty third" item looks addressed by `REVIEW_COLUMNS` (fixed-width columns); confirm in a browser.
- Phase 3 groundwork: `createSession(ids, startingBoxes)` accepts boxes; definition of starting boxes to confirm with the user (most recent grade across all tests vs latest test of that set).

## Working with this user

- **Working mode (also in Claude memory)**: Claude writes the code, but the user approves each decision and reads code in small slices. Propose → wait for OK → build → explain → pause. When the user gives explicit change requests, just do them. Show each change (diff or excerpt) after making it.
- Learning project aimed at junior developer interviews: they want to understand and explain everything. Walkthroughs go through the user's global `/teach` skill (only the user starts it). Their weak spots right now (in the profile): closures/effects (stale values, leftover listeners, `[]` deps), focus management, and answering "what if" with exact traced values. Connect explanations to these when relevant.
- They edit files constantly, including mid-task. Re-read before editing; treat their changes as intended.
- They iterate visually with mockups (`docs/mockups/revisions/`); say plainly when part of a mockup has a problem.
- When asked "what do you think / you decide", recommend with reasons and implement. When ambiguous, pick the most consistent reading, do it, and state the interpretation.
- Verify every change with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`); say plainly nothing was checked in a browser. Run Prettier on files Claude rewrites (not on files that weren't formatted before).
- They commit themselves; Claude may draft commit messages on request (their style: one past-tense paragraph, no subject line). Don't commit unless asked.

## Verification status

At the time of writing (2026-12-07, after the last code change; uncommitted changes listed above): `npx tsc -p .` passes, `npm run lint` passes, `npm run build` passes, `npm test`: **479 passed, 0 failed**.


---

<!-- Archived by /refresh on 2026-12-08 02:15 -->

# Session Recap

_Last updated: 2026-12-07_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 frontend against mock data. Since `2302374`, uncommitted (the user commits themselves): Test Mode revised from mockups `docs/mockups/revisions/Test-1.png` to `Test-4.png` (percentage scores, expired questions, Track Record panel, scoring dialog, results stats), student study sessions now start from test grades, and `RouteError` is fixed. All checks pass (530 tests). **Study Mode is done for guests and students** (the user confirmed: students browse a set's questions on the set overview page; that list *is* the browse feature). **Next: the auth pages (login, signup, forgot password, reset password) and the Dashboard.** Still owed: hook tests for `useStudySession` (open item 2).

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

- **Browse = the set overview's question list (user).** The roadmap's flip-through items (answer reveal, previous/next, card position, shuffled/sequential) are not being built; the full Q&A list on the set overview covers browsing for students.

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

1. ~~**HEAD (`2302374`) fails `tsc`, the build and 4 tests.**~~ **Fixed (uncommitted):** `contained ? "" : "page-container py-10"` restored on the new layout; the 4 tests now expect "Not Found".
   - The user edited `router/RouteError.tsx` before committing: title case "Not Found" / "Something Went Wrong", the back link moved above the heading, and the wrapper is now `flex flex-col gap-5` with **no `page-container`**.
   - Effects:
     - (a) `contained` is unused → TS6133, so `npm run build` fails.
     - (b) 4 tests expect the heading "Not found": in `Study.test.tsx` (×2), `StudySessionPage.test.tsx`, `TestPages.test.tsx`.
     - (c) Root-level error pages (a session-URL 404, crashes) now have no page padding.
   - **Likely fix:** restore `contained ? "" : "page-container py-10"` around the new layout and update the 4 tests to "Not Found". Ask the user first, since these were their own edits.
2. **To do: hook tests for `useStudySession`** (#5): `endedAt` set on the final answer, and that `startingBoxes` passed in are used. Restart is now a remount, so test the hook without it. The user hasn't learned testing yet; Claude writes these, or they become a `/teach` exercise.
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
9. Older: `NavItem` can't style Login as a button; Footer icons aren't links; `assets/SWEHandbook.svg` unused; README `UserCardProgress` description stale; Phase 3 starting boxes for authenticated study are now built (`study/leitner/startingBoxes.ts`, read by `StudySessionPage` for students).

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


---

<!-- Archived by /refresh on 2026-12-08 12:37 -->

# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode scoring) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

**Next session (decided 2026-12-08): start the Dashboard.** Study and Test Mode are done; the user approved Test Mode, including the Test History table. Auth pages wait for the backend (open item 3). The Dashboard should reuse `scoreTone` for score colors and `getAttempts`/`getTrackRecord` for history.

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


---

<!-- Archived by /refresh on 2026-12-08 15:30 -->

# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode scoring, score colors, pagination) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 frontend against mock data. **Study Mode and Test Mode are done and approved by the user** (everything committed; HEAD `36a3b9a`, working tree clean apart from these context files). This session added a paginated Test History table, unified score colors into six bands, warned before leaving a test, and polished the guest question bank (shimmer, green ANSWER). **Next session: start the student Dashboard** (`/dashboard`, still `<div>dashboard</div>` in `router/StudentRoutes.tsx`). Roadmap checklist: [docs/devnotes/roadmap.md](../../docs/devnotes/roadmap.md) "## Dashboard" (overall average, total questions assessed, strongest/weakest subjects, averages by subject and by set, recent tests, questions needing attention, visualizations, loading/empty/error states). No dashboard mockup exists yet in `docs/mockups/` (home has a `HomePageDashboard` marketing preview + `ReportCardPreview`). For a big feature: propose first and ask the real decisions (AskUserQuestion), or ask whether they have a mockup. Auth pages wait for the backend.

## Code architecture (as built)

All paths under `client/src/`.

**Routing** (`createBrowserRouter`, data router):
- `router/AppRouter.tsx`: `"/"` → `RootLayout` → pathless route with `errorElement: <RouteError />` and `HydrateFallback: Spinner`, then `PublicRoutes` + `StudentRoutes`. `/admin` has no errorElement.
- `router/notFound.ts`: loaders `throw notFound({ message, back: { to, label } })`. `router/RouteError.tsx`: back link + `h1`; adds `page-container py-10` unless `contained`.
- `features/study/studyRoute.tsx` (under `DenyRole admin`) and `features/test/testRoute.tsx` (under `RequireRole student`): `path` → `<SubjectLayout basePath>` → `{ errorElement: <RouteError contained />, HydrateFallback: Spinner }` → `:subjectId?`, `:subjectId/:setId`. `.../session` sits outside the layout. Tests: `renderRoutes([testRoute])`.
- `SubjectLayout` (`features/study/page/`): `data-fit-screen`; on lg the sidebar stays put and only the content column scrolls (`key={pathname}`, so search-param changes don't remount).

**Loaders:** `features/study/page/loaders.ts` `contentLoaders(basePath)`. `features/test/loaders.ts`: `testSetupLoader` → set + `trackRecord` + `history: getAttemptPage(tests, setId, 1)` (re-runs on each visit); `testSessionLoader` → set + `timerSeconds` from `?timer=`.

**Study** (`features/study/`): picker `Study.tsx`; `SetOverview` + `components/QuestionBank.tsx` (students: every Q&A, QUESTION and ANSWER labels both green; guests: 3 blurred `inert` cards behind a sign-up panel that now has the shimmer span, same as `SessionSummary` and `HomePageCTA`); `leitner/startingBoxes.ts`; `StudySessionPage` reads test history once for starting boxes. `grades.ts` is the one source of grade wording/colors (`label`, `description`, `numberClass`, `chipClass`, …).

**Test** (`features/test/`):
- `testSession.ts` (pure scoring: `testScore`, `totalClockMs`, `GRADE_PERCENT`, `getResults`, timer presets).
- `trackRecord.ts`: `getTrackRecord`, `latestScore`, **`getAttempts(history, setId)`** → `Attempt { id, endedAt, score, change (vs. previous, null for first), expired, total, clockMs, responses }` newest first, **`getAttemptPage(history, setId, page, pageSize = ATTEMPTS_PER_PAGE=10)`** → `AttemptPage { attempts, total, page, pageCount, pageSize }` (changes computed over the full list before slicing; page clamped; NaN → 1; empty set → one empty page). Dashboard should reuse these.
- `data/testHistory.ts`: in-memory, newest first. Variables & Scope (`SUBJECTS[0].sets[0]`) has **12** seeded attempts (two table pages), React's first set 1, other sets none.
- `data/attemptsApi.ts`: mock `fetchAttemptPage(setId, page)` (async, 150ms delay), stand-in for `GET /api/sets/:setId/attempts?page=N`.
- `formatTakenAt.ts` (en-US): `formatTakenDate` "Dec 8, 2026", `formatTakenTime` "11:19 AM", `ordinalSuffix`, `takenAtParts` (for "December 5<sup>th</sup>, 2026 at 11:14 AM").
- `hooks/useLeaveWarning.ts(when, message)`: `beforeunload` + `useBlocker(when)` with `window.confirm(message)` in an effect (proceed/reset). Needs a data router. Used in `TestRun` with `!test.finished` and the user's message "End this session? Your peformance during this test won't be saved." (typo is the user's; the test in `TestPages.test.tsx` copies it exactly).
- `page/TestSetup.tsx`: grid `xl:grid-cols-[minmax(0,1fr)_300px]`: left column (`xl:flex xl:flex-col`) header, rules, form (`xl:flex-1 xl:flex-col`, fieldset `xl:flex-1`, Begin Test `self-start`) so the form and `TrackRecordPanel` (`xl:mt-8`, grid-stretched) always end level; then `<TestHistory setId history className="xl:col-span-2" />`.
- `components/TestHistory.tsx`: header "Test History" + `ScoringInfo` ⓘ, right side "N Total Attempts" / live "Showing a – b". Table columns DATE (date + muted time, `<th scope="row">`), SCORE (`scoreTone().text`, 19px bold), CHANGE (arrow ±N, sr "up N points", "First"/"Same"), EXPIRED ("N of M", `text-red-50` when > 0), TIME, View Results. `Pagination`: Previous / page numbers / Next, `data-page`, `aria-disabled` (not `disabled`, keeps focus), `aria-current="page"`; state `shown` + `loading` (`aria-busy`, dimmed) + `latestRequest` ref drops stale responses. No error state yet (mock never fails). `AttemptResults`: one native `<dialog>` per row; groups Expired → 1 → 2 → 3 → 4 (empty omitted), separated by `divide-y divide-line-200`; group header = bold keyword in `numberClass` (Expired `text-red-0`) + `g.description` on the left, count on the right; each question row has its badge (`chipClass`, clock for expired), **no answers**.
- `components/TrackRecordPanel.tsx` (user reworded empty state to "No Attempts Yet"), `ScoringInfo.tsx`, `TestResults.tsx`, `QuestionTimer.tsx` unchanged this session.

**Shared UI:** `components/ui/scoreTone.ts` = the one source of score colors: `BANDS` table → `ScoreTone { bar, stroke, text }`; 90 green-100, 80 green-0, 70 yellow-100, 60 orange-100, 40 red-0, else red-100. Used by `ScoreBar`, `ScoreDonut`, `TestHistory`, home `ReportCardPreview`. Tokens added in `index.css`: `--color-yellow-100 #f2c94c`, `--color-red-50 #e84e4e` (red-100 lightened for small text: 4.9:1 on surface-100, 4.6:1 on surface-200).

**Auth:** `AuthProvider` starts `user = null`; every full page load logs you out. Left as is until the backend.

**Tests:** 571 tests, 13 files. `renderRoutes` (memory data router + fixed auth). Hook needing a router is tested by rendering a tiny route (`useLeaveWarning.test.tsx`). `window.confirm` is spied. `test/setup.ts` stubs `HTMLDialogElement.showModal/close`. Two ⓘ buttons on the setup page, so tests scope by region (`it.each(["Track Record", "Test History"])`).

## Decisions and their reasons

- **Pagination keeps the page out of the URL** (user): page buttons carry `data-page` and call the API; loader sends page 1. (Rejected: Claude's `?page=N` loader param.) Caveat told to user: the request URL is still visible in DevTools; the server must authorize.
- **Test History columns**: date, score, change vs. previous, expired, time (user picked change + expired; declined timer setting). Time = time on the clock (consistent with results/Track Record).
- **Results dialog lists questions only, no answers**: it's an overview of what they struggled with, not a review (user). Order Expired → 1 → 2 → 3 → 4.
- **Six score bands** (user-approved) with edges at all-one-grade scores, so saturated red means expired questions dragged the score below 40.
- **Expired counts use `red-50`, not `red-100`** at regular weight (user declined making the text bold); scores use red-100 only at 19px bold (large text, 3:1).
- **Average Grade tile stays** counting expired as 1 (user: users shouldn't let questions expire).
- **Leave warning covers all in-app navigation**, not just unload (user asked for back link, navbar, logo, logout, footer).
- **404 catch-all unification deferred** by the user; auth testing deferred to backend.
- Earlier decisions still stand (history.md): expired = grade 1 + `expired: true` scoring 0%; 100/80/60/40 scale; ⓘ beside every score; nested URLs + loaders; restart/retake by key; timer in `?timer=`; dark-only; never show boxes; browse = set overview list; in-memory test store (localStorage rejected).

## Open items

1. **Grade description wording (unanswered):** mockup shows "Don't understand this" (no "I"); code uses `grades.ts` `description` "I don't understand this". Asked whether to change here only or everywhere.
2. **Pagination error state:** none yet; proposed adding "Couldn't load this page" + retry when the real API arrives.
3. **Deferred: 404 not-found handling.** Claude's earlier proposal (`notFoundLoader`, `*` routes inside the sidebar boundaries, `PublicRoutes` `*` → `RouteError`) is in history.md. Don't apply without asking.
4. **Auth** resets on page load; Login ignores `state.from`. Wait for backend.
5. To do: hook tests for `useStudySession` (`endedAt` on final answer, `startingBoxes` used) and `useTestSession`.
6. **Not checked in a browser by Claude:** Test History table/pagination/dialog, six-band colors (home preview "State and Hooks" 75% is now yellow), panel height alignment, leave prompts. The user has looked at and approved Test Mode overall.
7. Small/older: `GradeCounts` `"question "` trailing space; shimmer tilt −20° → −30° (unanswered); `/refresh` cost changes (unanswered); Test imports heavily from `features/study/`; `REVIEW_COLUMNS` comment mismatch; `byTry` hardcodes 3 tiles; tautological `countCards` test; `grades.ts` stores each grade twice; `progress.boxes` unused; `Study.tsx` hardcoded `id="subject-heading"`; `NavItem` can't style Login as a button; `assets/SWEHandbook.svg` unused; README `UserCardProgress` stale. Footer icons are now placeholder `<Link to="dummypage">`s (user's).

## Working with this user

- Claude writes code; the user approves each decision and reads code in small slices (also in Claude memory). For explicit change requests, just do them. Show each change and explain afterwards. For a big feature, propose first and ask the real decisions (AskUserQuestion worked well).
- They send mockups (`docs/mockups/revisions/<area>/`) and say "improve them if you can": state design changes up front, then build. When asked "what are your thoughts", give a recommendation with the trade-off (e.g. contrast numbers), then do it.
- They often redirect mid-turn with a better idea (e.g. pagination without URL params): adopt it, note any caveat briefly.
- They edit files constantly, often mid-turn (wording, title case). Re-read before editing; treat changes as intended; when their edits break tests, update the tests to their wording and say so (point out typos rather than fixing their copy).
- They test visually and send screenshots. Say plainly what hasn't been checked in a browser.
- "Center" means centred in the visible space they mean. Ask or read the mockup when ambiguous.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`). Prettier only on files Claude rewrote or that were formatted before; test files aren't formatted. No `.at()` (ES2020 target).
- Check text-color contrast (WCAG 4.5:1 small, 3:1 large) when adding colors; the user accepted token additions for this.
- They commit themselves. Commit message: one past-tense paragraph, no subject line.

## Verification status

At the time of writing (2026-12-08, HEAD `36a3b9a`, only `.claude/contexts/` files modified):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes.
- `npm test`: passes (571 tests, 13 files).


---

<!-- Archived by /refresh on 2026-12-08 16:15 -->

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


---

<!-- Archived by /refresh on 2026-12-08 17:22 -->

# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode scoring, score colors, pagination, Dashboard rules) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 frontend against mock data. Study, Test Mode and now the **student Dashboard are done**. The Dashboard UI was built from the mockups (`docs/mockups/revisions/dashboard/dashboard-part-2.png` = top, `dashboard-part-1.png` = bottom), revised from one round of user feedback, and the user said "it looks good". Hook tests for `useStudySession` and `useTestSession` were added. **Not committed yet**: HEAD is `3502bdc` (dashboard data layer); the user commits themselves, and a draft message was given at the end of the session. Next: whatever the user picks from the roadmap (check `docs/devnotes/roadmap.md` Phase 3–5; don't build later phases early).

## Code architecture (as built)

All paths under `client/src/`.

**Routing**: unchanged (see history.md). `router/StudentRoutes.tsx`: `{ path: "dashboard", loader: dashboardLoader, element: <Dashboard /> }` + `testRoute`.

**Dashboard** (`features/dashboard/`):
- Data (unchanged this session): `scores.ts` (`SetScore`, `TestedSet`, `SubjectScore`, `Overview`, `getSubjectScores`, `getOverview`, `getTestedSets`, `getNeedsReview` (< `NEEDS_REVIEW_BELOW` = 60), `getMasteredSets`), `activity.ts` (`getActivityWeeks` 26 full Sun–Sat weeks with `future` flags, `getStreaks`), `loader.ts` → `DashboardData { overview, study, tests, subjects, needsReview, masteredSets, testedSets }`.
- `plural.ts`: `plural(n, word)` → "1 set" / "3 sets".
- `page/Dashboard.tsx`: h1, `SummaryTiles`, two `ActivityCalendar`s (`lg:grid-cols-2`), `SubjectOverview`, `NeedsReview`, `MasteredSets`, `TestHistory`, then an **unwired** Account Settings `<button>` (primary) at the bottom right.
- `components/SummaryTiles.tsx`: Overall Average tile (title centered, `InfoTooltip` "About Overall Average", `ScoreDonut size="lg"`, "No tests yet" when null); the three stats as a bare `<dl>` (no tile) with `divide-y` lines; `SubjectTile` for Strongest/Weakest: name or "—", plus Study (`/study/:subjectId`) and Test (`/test/:subjectId`, the set picker) links named "Study React.js" etc., hidden when no subject.
- `components/ActivityCalendar.tsx`: CSS grid `auto repeat(26, minmax(0,1fr))`; row 1 month labels over the first week whose Sunday starts a new month (never on week 1); Mon/Wed/Fri labels; cells `aspect-square` colored by `LEVELS` (count capped at 4: `line-200`, `green-200`, `green-100/70`, `green-100`, `green-0`); future days are empty spans; hover `title` "2 tests · Dec 3, 2026" / "No tests · …". The grid is `role="img"` with label "Test Streak: active on N days in the last 26 weeks". Header right: "Current Streak N days"; bottom row: "Longest Streak N days" left, Less→More legend right (the user renamed the labels to "… Streak").
- `components/DashboardPanel.tsx`: title + `InfoTooltip` ("About {title}") + count on the right; body `h-[300px] overflow-auto` (fixed height, scrolls inside, sideways too: table `min-w-[760px]`); `isEmpty` shows the `empty` message centered in the same space; `tbody divide-y`. Also exports `WhenCell` (date + muted time via `formatTakenDate`/`formatTakenTime`, or "Never").
- `components/tableStyles.ts`: `cell`, `headCell` (sticky, `bg-surface-100`, bottom line drawn as `shadow-[inset_0_-1px_0_…]` plus a soft drop shadow, because a sticky cell's border scrolls away), `textLink` (faint underline, green on hover), `rowButtonPrimary` / `rowButtonSecondary` (compact `min-h-9` buttons, used in rows and the subject tiles).
- `components/DashboardTables.tsx`: `SubjectOverview` (Subject, Average donut `sm`, Best Set, Worst Set or "—", Last Studied, Last Tested); `SetsWithActions` shared by `NeedsReview` and `TestHistory` (Subject, Set, Recent Score donut, Last Studied, Last Tested, sr-only "Actions" column with Study/Test links `aria-label`led "Study {set}"); `MasteredSets` (Subject, Set, Total Attempts, Last Studied, Last Tested). Subject names link to `/study/:subjectId`, set names (incl. best/worst) to `/study/:subjectId/:setId` (`SubjectLink`, `SetLink`). Set name is the row header (`th scope="row"`).
- Tests: `components/fixtures.ts` (`testedSet`, `subjectScore`, `overview` builders, `DEC_5`), `ActivityCalendar.test.tsx` (8, fixed now Tue Dec 8 2026), `SummaryTiles.test.tsx` (6), `DashboardTables.test.tsx` (13), `page/Dashboard.test.tsx` (7, against seeded data via the real route).

**Shared UI** (`components/ui/`): new `InfoTooltip.tsx` (ⓘ button, tooltip `role="tooltip"` linked by `aria-describedby`, shown on hover of the wrapper or focus, hidden on blur/leave/Esc; uses the `hidden` **attribute** so jsdom tests can check visibility) + `InfoTooltip.test.tsx` (5). `ScoreDonut` gained `size="sm"` (`size-14`, 13px text) for table rows. Still: `scoreTone.ts`, `ScoreBar`, `Spinner`, `buttonStyles.ts`; `features/test/components/ScoringInfo.tsx` (ⓘ + native dialog, used in Test Mode; no longer on the dashboard).

**Hook tests (new)**: `features/study/hooks/useStudySession.test.ts` (10) and `features/test/hooks/useTestSession.test.ts` (8). Both fake only `Date` (`vi.useFakeTimers({ toFake: ["Date"] })`) and check `onFinish` is called exactly once, including under `renderHook(..., { reactStrictMode: true })`. Study: starting boxes, answers recorded per card, mastered removal, retirement after 3 answers and `retiredCards`, `durationMs` (includes time before the first answer), no `onFinish` needed. Test: shuffled order, `cardsById`, grade/expire, stale-index calls ignored, results (score 67 for 4/4/expired), no second report after the end.

**Study / Test**: unchanged this session (see history.md for `studyHistory.ts`, `attemptsApi.ts`, `TestHistory.tsx`, seeds). Closures (`SUBJECTS[0].sets[1]`) must stay untested; `StudySessionPage.test.tsx` mocks both `studyHistory` and `testHistory`.

## Decisions and their reasons

- **Dashboard feedback round (user):** Overall Average uses a tooltip, not the scoring dialog; its title is centered; the three stats aren't in a panel, divided by thin lines; Strongest/Weakest get Study + Test buttons; longest streak moved to the calendar's bottom left so the current streak is alone top right; subject and set names in tables link to their Study pages; header rows keep a line plus slight shadow while scrolling (Claude explained the border scrolls away on sticky cells and used a box-shadow).
- **Subject Test button → `/test/:subjectId`** (set picker), since a test is always one set.
- **Donut colors follow `scoreTone`**, not the mockup's all-green rings.
- **Grade wording: keep first person** ("I don't understand this", and the other three already start with "I"). User decided; mockup wording "Don't understand this" rejected. No code change was needed.
- **Test row buttons are compact** (`rowButton*`), not `buttonClass`, to fit rows; same colors.
- Earlier dashboard decisions still stand: two calendars, set score = latest attempt, overall average = mean of tested sets, no pagination ("Showing 1–10" dropped), Subject Overview doesn't expand, Account Settings unwired. Older decisions: see history.md.

## Open items

1. **Not checked in a browser by Claude:** the whole dashboard (tooltip positions near edges, sticky header shadow, calendar on narrow widths). The user viewed it and approved after the feedback round.
2. **Calendar's lightest green (`green-200`) is close to an empty day (`line-200`)**; offered a brighter level 1, user hasn't asked for it.
3. **No error states** for a real dashboard/pagination/results fetch; proposed "Couldn't load" + retry when the API arrives.
4. **Deferred: 404 not-found unification** (proposal in history.md). Don't apply without asking.
5. **Auth** resets on page load; Login ignores `state.from`. Wait for backend.
6. Small/older: `GradeCounts` `"question "` trailing space; shimmer tilt (unanswered); Test imports heavily from `features/study/`; `REVIEW_COLUMNS` comment mismatch; `byTry` hardcodes 3 tiles; tautological `countCards` test; `grades.ts` stores each grade twice; `progress.boxes` unused; `Study.tsx` hardcoded `id="subject-heading"`; `NavItem` can't style Login as a button; `assets/SWEHandbook.svg` unused; README `UserCardProgress` stale; footer icons link to placeholder `dummypage`; `min-w-[560px]` in TestHistory (cosmetic); HeroFlashcard keeps its own copy of grade labels/colors (amber for 2, not orange).

## Working with this user

- Claude writes code; the user approves decisions and reads code in small slices (also in Claude memory). **Exception:** when they say "build until there is visible product" or similar, build all the slices in one go, then walk through them file by file in reading order (done this session, accepted).
- For feedback lists, do each point, say plainly where Claude deviated (e.g. replaced their `gap-6` with padding for dividers) and give an opinion when asked ("or what do you think?").
- They edit files constantly (this session: `gap-7`, `gap-6`, "Current Streak"/"Longest Streak"). Re-read before editing; treat changes as intended; tests follow their wording.
- When asked to "create tests and make sure it functions", write tests for edge cases the seeded data can't reach (fixtures), then **break the code on purpose to prove the tests fail**, restore, and report it. They liked this.
- They send mockups and say "improve them if you can": state design changes and defaults up front, then build.
- Say plainly what hasn't been checked in a browser.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`). Full-suite runs occasionally time out under CPU load; rerun the file alone before blaming a change. Prettier only on files Claude wrote or that were formatted before; test files aren't formatted. No `.at()` (ES2020). In fake-timer tests, `performance.now()`/`process.hrtime` are faked: use `vi.getRealSystemTime()` for real timings.
- Check text-color contrast (WCAG 4.5:1 small, 3:1 large) when adding colors.
- They commit themselves. Commit message: one past-tense paragraph, no subject line.

## Verification status

At the time of writing (2026-12-08, HEAD `3502bdc`, uncommitted dashboard UI + hook tests + context files):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes.
- `npm test`: passes (656 tests, 22 files).


---

<!-- Archived by /refresh on 2026-12-08 21:45 -->

# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode, Dashboard, **accounts and auth**, the test-writer workflow) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Walkthrough notes from earlier `/teach` sessions: [.claude/teach/progress.md](../teach/progress.md).

## Where things stand

Phase 3 (student frontend) is done, and the auth pages and Account Settings were built this session against a mock auth API. The user chose to build these before the backend, overriding the earlier note that auth pages would wait for it. **Not committed**: HEAD is `569fce5` (Dashboard UI). On top of it are all the auth/account files, the dashboard subject-tile average, and the user's own CLAUDE.md, hook, agent and prettier changes. The user commits themselves; a draft message was given at the end of the session. **Next: Phase 4, the admin pages.** Before writing code, settle the questions under Open items 1.

## Code architecture (as built)

All paths under `client/src/`. Routing, layouts and Study/Test/Dashboard internals are unchanged; see history.md for those.

**Auth** (`features/auth/`):
- `AuthContext.ts`: `User { id, name, email, role, joinedAt (ms) }`; context `{ user, login(user), logout(), updateUser(user) }`.
- `AuthProvider.tsx`: holds the user in state only, so a reload logs everyone out. It has an optional `initialUser` prop that only tests pass. The old `MOCK_USERS`/`currentUser` hand edit is gone.
- `authApi.ts` (the mock API; when the backend arrives, only this file changes):
  - Accounts are kept in an in-memory `Map` keyed by lowercased email.
  - `AuthError(message, field?)`: `field` names the form field the message belongs under.
  - `DELAY_MS` is 400, or 0 when `MODE === "test"`.
  - Functions: `login`, `signup`, `requestPasswordReset`, `resetPassword(token, pw)`, `updateProfile(userId, name, email)`, `changePassword`, `deleteAccount(userId, pw)`, `createAdmin(email, pw)`, and `resetMockAccounts()` for tests.
  - `login` mock shortcut: an unknown email creates the account on the spot with the password typed, as an admin if the email contains "admin". A known email must use its own password. `resetPassword` fails only for `token === "expired"`.
- `validation.ts`: `validateName`, `validateEmail`, `validateCurrentPassword`, `validateNewPassword`, `validateConfirmPassword`, `MIN_PASSWORD_LENGTH` = 8, `MAX_NAME_LENGTH` = 60. Each returns `string | null`.
- `hooks/useAuthForm.ts`: `{ initial, validate, onSubmit, clearOnSuccess? }` → `{ values, field(name), formError, submitting, succeeded, handleSubmit }`.
  - Errors appear only on submit and stay until the next submit.
  - Focus goes to the first invalid field. The order of `initial`'s keys is the order of the fields, and inputs are found through `form.elements.namedItem(name)`.
  - An `AuthError` with a known `field` shows under that field and focuses it. Other errors go to `formError`.
  - A second submit while one is running is ignored.
- `components/`:
  - `FormField`: label, hint and error linked with `aria-describedby`; `aria-invalid` while there's an error; an optional `trailing` slot inside the input.
  - `PasswordField`: Show/Hide button, `aria-label` "Show {label}".
  - `FormMessages`: `FormAlert` (`role="alert"`) and `FormStatus` (a `role="status"` region that is always in the page, hidden with `empty:hidden`).
  - `AuthCard`: centered panel 440px wide. `focusTitle` plus a `key` focuses the h1 when a success card replaces its form.
  - `authStyles`: `textLink`, and `busy` (styles for `aria-disabled`; submit buttons use `aria-disabled`, not `disabled`, so they keep focus).
- `pages/`:
  - `Login`: links to Forgot password and Sign up. The user removed the dev-only mock note.
  - `Signup`: name, email, password, confirm. The user rewrote its description.
  - `ForgotPassword`: shows "Check your email" afterwards, without saying whether the account exists.
  - `ResetPassword`: needs a token; its form is a separate `ResetForm` component.

**Account** (`features/account/`):
- `page/AccountSettings.tsx`: "Back to Dashboard" link (`homePathFor(role)`), h1, then `ProfileSection`, `PasswordSection`, `CreateAdminSection` (admins only) and `DeleteAccountSection`, in a `max-w-[760px]` column inside `page-container`.
- `components/SettingsSection.tsx`: panel named by its h2; `tone="danger"` gives the red border.
- `ProfileSection`: one form for Name and Email, prefilled; "Save changes" → "Profile saved."; the "Joined" date sits under a divider at the bottom. **No password is needed to change the email** (the user's decision this session; `EmailSection` was deleted).
- `PasswordSection`: clears its fields on success.
- `CreateAdminSection`: email, password, confirm; message "Admin account created for x".
- `DeleteAccountSection`: native `<dialog>` with a password field, then `navigate("/logout")`.

**Wiring:**
- `router/guards.tsx`: `GuestOnly` redirects to `state.from` (pathname/search/hash), else `homePathFor(role)`.
- `PublicRoutes`: the real Signup, ForgotPassword and ResetPassword pages.
- `StudentRoutes`: `account`. `AdminRoutes`: `account`.
- Both navs have "Account" before Logout.
- `Dashboard.tsx`: the Account Settings button is now `<ButtonLink to="/account">`.
- `buttonStyles.ts`: new `danger` variant (`bg-red-100 text-light-0 hover:bg-red-200`, 4.9:1).

**Dashboard tweak:** in `SummaryTiles.tsx`, `SubjectTile` shows "Average score: N%" (13px `text-muted-200`) under the subject name. The user is brainstorming more details to fill the tile. Claude suggested sets tested ("3 of 5"), best or weakest set, and last tested date; none is chosen yet.

**Tests:**
- `test/renderAuthApp.tsx`: the real `AuthProvider` and guards, with stand-in headings for Home, Dashboard, `test/react` and Admin dashboard. Returns `{ user, router }`.
- `features/auth/validation.test.ts`, `authApi.test.ts`, `pages/AuthPages.test.tsx`, `features/account/page/AccountSettings.test.tsx`. The test-writer agent updated the last two for the Profile merge.
- `renderWithProviders.tsx`: `STUDENT` gained `email` and `joinedAt`.

## Decisions and their reasons

- **Mock auth API in one file** (`authApi.ts`), in the same pattern as `fetchAttemptPage`: the pages already handle waiting and failures, so swapping in the backend touches nothing else.
- **Admin-by-email login shortcut** (an email containing "admin" logs in as an admin): the user approved it as a dev convenience. The real login accepts only existing accounts.
- **Admins are created only by admins**, in Account Settings: that is how new admins get a login. The user specified this. Claude added a Confirm password field beyond the user's "email and password" and flagged it; the user didn't object.
- **The `GuestOnly` guard does the post-login redirect**, not `Login`: if `Login` also navigated, it would start a second navigation competing with the first, which goes wrong when the destination has a loader.
- **No password needed to change the email.** The user decided this. Claude noted the takeover risk: the reset link goes to the email, so someone at an unlocked computer could change it and then reset the password. The suggested backend fix is a confirmation link sent to the new address. Don't reintroduce the password field.
- **Profile and Email are one section** (the user asked), the join date goes at the bottom, and the "You log in with x" text was removed (the user asked).
- **"Account" link in both navs** (Claude's addition, flagged; the user didn't object). Admins have no dashboard button to reach the page otherwise.
- **Separate forms per section** on Account Settings: changing one setting never sends the others.
- Earlier decisions are in history.md: dashboard rules, `scoreTone` colors, first-person grade wording, compact row buttons, and others.

## Open items

1. **Phase 4 (admin) questions, unanswered:**
   - (a) Does the user have admin mockups?
   - (b) Proposed order: content management (subjects → sets → cards), then users, then the admin analytics dashboard.
   - (c) Admin CRUD needs a mutable mock content API (like `authApi`) that Study and Test also read, instead of the fixed `SUBJECTS` in `study/data/mockStudyData.ts`. Get approval before doing this; it changes how Study and Test load content.
   - (d) The `AdminNavBar` "Dashboard" link points to `/study`, which sends admins to `/unauthorized`. Fix it with the admin dashboard.
2. **Not checked in a browser:** the auth pages, Account Settings, the delete dialog and the subject-tile average. The user has viewed the dashboard in earlier sessions.
3. `.claude/contexts/test-todos.md` doesn't exist yet; the test-writer agent creates it when it has open items. `current-feature.md` is empty.
4. Carried over: no error states for real fetches (proposed "Couldn't load" plus retry once the API exists); 404 not-found unification is deferred (don't apply without asking); the calendar's lightest green is close to an empty day; the small leftovers listed in history.md (`GradeCounts` trailing space, footer `dummypage` links, `HeroFlashcard` grade-color copy, and others).

## Working with this user

- Claude writes code; the user approves decisions and reads the code in small slices (also in Claude memory). **Exception:** when they say "build everything until it's visible", build all the slices, then give a reading order for their walkthrough (done this session, accepted).
- Propose a plan with defaults and wait for an OK before building a new feature. For small direct requests ("add X", "move Y"), just do them.
- They edit files constantly (this session: Login mock note removed, Signup description, `gap-*`/padding tweaks in SummaryTiles and DeleteAccountSection). Re-read before editing and treat their changes as intended.
- **After a feature, run the `test-writer` agent** (CLAUDE.md rule, added this session). Don't edit its tests to make them pass. For a trivial display change Claude updated tests itself and said so.
- They like seeing proof that tests can fail: break the code on purpose, run the tests, restore.
- Say plainly what hasn't been checked in a browser, and flag every deviation from what they asked.
- Check text-color contrast (4.5:1 small text, 3:1 large) when adding colors.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()` (ES2020 target).
- They commit themselves. Commit message: one past-tense paragraph, no subject line.

## Verification status

At the time of writing (2026-12-08, HEAD `569fce5` with the uncommitted auth/account work):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes.
- `npm test`: passes (713 tests, 26 files).


---

<!-- Archived by /refresh on 2026-12-09 12:16 -->

# Session Recap

_Last updated: 2026-12-08_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode, Dashboard, accounts and auth, **content statuses, ids and slugs, deleting, pagination**, the test-writer workflow) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). The pending fade-out task is in [current-feature.md](current-feature.md). The test-writer's open items are in [test-todos.md](test-todos.md).

## Where things stand

Phase 4 (admin) is under way. **Admin content management is built**: subjects → sets → cards, with list, create, edit, delete, status and pagination, all against a mock content API. Mockups: `docs/mockups/revisions/admin/` (`admin-subjects.png`, `admin-subject-overview.png`, `admin-set-overview.png`).

**Not committed.** HEAD is `64d75aa` (auth pages and Account Settings, committed by the user). Everything from this session is uncommitted. The user commits themselves.

**Next:**
1. Get the user's approval for the two test-todos fixes (Open items 1).
2. The notice fade-out (current-feature.md).
3. Walk the user through the code. They asked to review it themselves after the tests pass.
4. Then the rest of Phase 4: switch Study, Test and the Dashboard to `contentApi`; Users; the admin dashboard.

## Code architecture (as built)

All paths are under `client/src/`.

**Content data** (`features/content/`):
- `types.ts`:
  - Constants: `MAX_CARDS_PER_SET` = 30 and `CONTENT_PAGE_SIZE` = 10.
  - `ContentStatus`.
  - Stored shapes: `AdminSubject` and `AdminSet` (with `slug` and `status`).
  - API shapes: `SubjectSummary` and `SetSummary` (with `slug`, `setCount`/`cardCount`, and `subjectId` on sets), and `Page<T> { items, total, page, pageCount, pageSize }`.
  - Inputs: `SubjectInput`, `SetInput`, `CardInput`, `SubjectUpdate`, `SetUpdate`.
- `contentApi.ts`, the mock API. Each function is commented with the REST call it stands in for.
  - Writes wait 400 ms (0 in tests); reads don't wait.
  - Seed: `SUBJECTS`, all published, with each slug equal to its id.
  - Reads:
    - `listSubjects(page)`, `listSets(subjectId, page)`, `listCards(subjectId, setId, page)`. `paginate` clamps the page to a real one.
    - `findSubjectBySlug(slug)`, `findSetBySlug(subjectId, slug)`, `getCard(...)`.
  - Writes:
    - `create`, `update` and `delete` for Subject, Set and Card.
    - They take ids and throw `ContentError(message, field?)`.
  - Ids and slugs:
    - New ids come from `newId(kind)`, a shared counter that gives `subject-1`, `set-2`, `card-3`.
    - New slugs come from `slugFor`. On rename, `renamedSlug` makes a new slug only if the new name slugs differently.
    - `RESERVED_SLUGS` = new, edit.
  - Other rules:
    - Duplicate names and titles are compared case-insensitively.
    - A full set throws "This set is full…".
  - `resetMockContent()` restores the seed and resets the counter (tests only).

**Admin content** (`features/admin/content/`):
- **Wiring:**
  - `paths.ts` builds every URL from slugs; edit-card URLs use the card id.
  - `loaders.ts`:
    - `subjectsLoader`, `subjectLoader` (subject plus sets page 1), `setLoader` (subject, set, cards page 1) and `cardLoader`.
    - They look content up by slug and throw `notFound` with a back link.
    - `CONTENT_PATH`.
- **Hooks:**
  - `useContentForm(defaultValues, save, onSaved?)` wraps React Hook Form:
    - It sets `reValidateMode: "onSubmit"`, so errors stay until the next submit, as on the auth forms.
    - A `ContentError` with a field goes to `setError(field)`; anything else goes to `root.server`, returned as `formError`.
    - A second submit while one is running is ignored.
    - With `onSaved` it calls that, usually to navigate. Without it (New Card) it resets the fields and exposes `saved`.
  - `usePagedList(initial, fetchPage)` returns `{ ...page, loading, onPage, goTo, reload }`, with a latest-request guard. Give the list a `key` so it remounts for a new parent.
  - `useNotice()` reads `location.state.notice` into state. `useNavigateWithNotice()` navigates with `{ notice, page? }` in state.
- `rules.ts`: `nameRules`, `titleRules` (60 characters), `descriptionRules` (200), `questionRules` (300) and `answerRules` (1000).
- `deleteDetails.ts`: the confirmation text for subjects, sets and cards.
- `components/`:
  - `AdminPageHeader`: back link, h1, action buttons, children and the notice (`FormStatus`).
  - `FormPage`, `FormShell` (the form panel with FormAlert, Save and Cancel) and `ContentField` (input or textarea registered with React Hook Form).
  - `StatusField`: radios for Draft, Published and Archived.
  - `SubjectForm`, `SetForm` and `CardForm`, each shared by its New and Edit pages.
  - `ListPanel`: heading (focusable, so focus can move there after a row delete), count, "Showing a – b", panel, empty message and `Pagination`.
  - `ContentTable`: the table markup, with an sr-only Actions column.
  - `RowActions`: Edit link and DeleteAction.
  - `DeleteAction`: the trigger (`row` or `page`), then a native `<dialog>` titled "Are you sure you want to delete {name}?" (the user's wording), the details line, a red "This is permanent…" line, and Cancel / Delete with a busy state and an error alert.
  - `StatusBadge`.
- `pages/`:
  - `SubjectsPage`: New subject button; table rows with Edit and Delete.
  - `SubjectPage`:
    - Header buttons Add set and Edit Subject (the `neutral` variant).
    - A `SetsList` keyed by `subject.id`, with Edit and Delete on each row.
    - A bottom-right "Delete this subject".
    - A row delete reloads the page and revalidates the loader.
  - `SetPage`:
    - Header buttons Add Card (an aria-disabled button when the set is full) and Edit Set.
    - A `CardsList` numbered across pages. Edit passes `state.page`, and coming back opens on that page.
    - A bottom-right "Delete this set".
  - `NewSubjectPage` and `NewSetPage` navigate to the new item's page with "Subject created." / "Set created.".
  - `EditSubjectPage` and `EditSetPage` navigate to the item's slug URL (new if renamed) with "Changes saved.".
  - `NewCardPage` stays on the form, clears it and shows "Card added.".
  - `EditCardPage` goes back to the set page on the page it came from, with "Card saved.".

**Wiring and shared changes:**
- `router/AdminRoutes.tsx`: the `content` children use `:subjectSlug`, `:setSlug` and `cards/:cardId`. Fixed segments (`new`, `edit`) beat params.
- `router/AppRouter.tsx`: the admin group has a pathless child with `errorElement: <RouteError />` and `HydrateFallback: Spinner`.
- `AdminNavBar`: Dashboard → `/admin/dashboard` (was `/study`); "Sets" was renamed **Subjects** → `/admin/content`.
- `features/auth/homePath.ts`: `canReturnTo(role, pathname)`, which `GuestOnly` uses. Admins return only to `/admin…` pages and students only to other pages. This fixed admins landing on `/unauthorized` after a reload logged them out on `/dashboard`.
- `components/ui/Pagination.tsx`: moved out of `TestHistory.tsx` unchanged.
- `buttonStyles.ts`: adds `smallButton` and the `neutral` variant (dark-200 on muted-200, 6.8:1).
- `tableStyles.ts`: adds `rowButtonDanger`.
- `authStyles.ts`: now holds the `input` class (moved from `FormField`).

**Tests** (written by test-writer): `content/contentApi.test.ts`, `admin/content/rules.test.ts`, `admin/content/pages/ContentPages.test.tsx` (it defines its own admin route setup), `auth/homePath.test.ts`, and login-redirect tests in `auth/pages/AuthPages.test.tsx`. `study/data/mockStudyData.test.ts` now uses `MAX_CARDS_PER_SET`.

## Decisions and their reasons

- **The nav item is "Subjects", URLs are `/admin/content/...`, and subjects, sets and cards are not tabs.** A set always belongs to a subject, so the pages follow the hierarchy, as Study's do.
- **Create and edit happen on their own pages, not dialogs** (user). After creating a subject or set, the app redirects to its page (user). New Card stays on the form, because cards are written several in a row (Claude's choice, flagged; the user didn't object).
- **React Hook Form only for the admin content forms**; the auth forms stay on `useAuthForm` (Claude's suggestion, not objected to).
- **Status is set on the Edit forms** (radios); new content is always a draft (user approved).
- **Edit and Delete on every row of all three lists**, plus a bottom-right Delete on the subject and set pages (user). The user removed the red "Delete Subject" / "Delete Set" panels; **only the button remains**.
- **Delete cascades with no undo, behind a confirmation dialog** that says it's permanent (user).
- **Pagination goes through the API, 10 per page, never in the URL** (user, same rule as Test History).
- **The card cap is 30** (user; was 25).
- **URLs read a `slug`; ids are fixed** (user). Renaming changes the URL "like a database change"; generated database ids are left for the backend design. Old links just 404 (user: "users can search for sets manually"); no redirect table.
- The user edited `DeleteAction` themselves: the new dialog title, the warning icon and box removed, and `max-w-lg`. They also changed the `RowActions` gap to `gap-3`. Keep their changes.

## Open items

1. **Waiting for the user's OK** (CLAUDE.md: fix test-writer findings only with approval), from test-todos.md:
   - (a) **Row button names lose their space**: screen readers read "EditJavaScript" and "Deletecard 3". In `RowActions.tsx`, `DeleteAction.tsx` and the full-set Add Card text in `SetPage.tsx`, move the space outside the sr-only span. **3 tests fail until this is fixed.**
   - (b) **Give the tables an accessible name**: add `aria-labelledby` pointing at the ListPanel h2.
2. **Split the test-writer into two agents** (user asked for a note on 2026-12-08; not done yet):
   - A **Sonnet** agent that writes the boilerplate tests from the feature description.
   - A **stronger-model** agent that runs the tests, works out which failures are real code bugs and which are test mistakes, and reports pass/fail results back to the main thread.
   - This touches `.claude/agents/test-writer.md` (its `model` frontmatter and instructions), a new agent file, the CLAUDE.md rule, and the guard hook `.claude/hooks/guard-test-files.mjs`, which currently allows only `test-writer` to write tests. Propose the split and get the user's approval before changing these files.
3. **Notice fade-out after 3 seconds** (user asked for a note, not a build yet): see current-feature.md.
4. **Not checked in a browser**: all the admin content pages, the login redirect fix, and the earlier auth, Account Settings and subject-tile work. Pagination needs more than 10 items to show; the seed has 4 subjects and at most 5 cards per set.
5. **Next Phase 4 steps** (from earlier proposals):
   - Switch Study, Test and the Dashboard to read published content from `contentApi`. Their URLs would then use slugs, and test history would point at ids.
   - Users management.
   - The admin analytics dashboard.
6. Carried over: no "Couldn't load" states for real fetches; 404 not-found unification is deferred (don't apply without asking); the calendar's lightest green is close to an empty day; the small leftovers listed in history.md. The `SubjectTile` extra details (sets tested, best set, last tested) are still undecided.

## Working with this user

- Claude writes code; the user approves decisions. For this feature they said **"no need to do it slice by slice"**: build it all, run the test-writer, then they walk through the code themselves. Give a reading order when it's done. Otherwise propose a plan with defaults first (see Claude memory).
- They give feedback in batches with screenshots or mockups, and edit files themselves often (this session: DeleteAction and RowActions). Re-read before editing and keep their changes.
- When their wording is ambiguous, ask with AskUserQuestion and state how you read their answer (for example, "delete this set button at the bottom of the subject page" meant "Delete this subject").
- Flag every deviation from what they asked. Say plainly what hasn't been checked in a browser.
- **After a feature, run the `test-writer` agent.** When behavior changes mid-run, `SendMessage` the running agent rather than starting another. Show its code findings and fix them only with approval; never edit its tests to pass.
- They like proof that tests can fail (break the code, run, restore; done this session with `reValidateMode`).
- Check contrast when adding colors. Verify with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()`.
- They commit themselves: one past-tense paragraph, no subject line. Run `/refresh` only when they type it.

## Verification status

At the time of writing (2026-12-08, HEAD `64d75aa` plus this session's uncommitted work):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes, with only the existing warning about chunks over 500 kB.
- `npm test`: **3 failed, 946 passed** (949 tests, 30 files). The 3 failures are the row-name tests in `ContentPages.test.tsx` (Open item 1a), waiting on the user's approval.


---

<!-- Archived by /refresh on 2026-12-09 18:06 -->

# Session Recap

_Last updated: 2026-12-09_

Stable facts and domain rules (stack, commands, Study/Leitner, Test Mode, Dashboard, accounts and auth, content statuses, ids and slugs, deleting, pagination, the test-writer workflow) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). The test-writer's items are in [test-todos.md](test-todos.md); everything there is ticked. [current-feature.md](current-feature.md) has nothing pending.

## Where things stand

Phase 4 (admin). Admin content management (subjects → sets → cards against the mock `contentApi`) was committed at `a7fc7c6`. This session polished it: fading notices, table names, Browse buttons, New Card's "Card N/30" label, red-tint delete buttons, the **Archived status removed**, Edit page titles that name the item, and a New Card reset bug fix. **None of it is committed** (the user commits themselves).

**Next:**
1. Ask about `MAX_CARDS_PER_SET` = 5 (Open item 1). It breaks 46 tests.
2. Walk the user through the code if they ask. The reading order was given in the last session: useNotice → FormMessages → AdminPageHeader → FadingStatus → NewCardPage/CardForm → useContentForm → listHeading/ListPanel/ContentTable → RowActions → button styles → Archived removal.
3. Then the rest of Phase 4: switch Study, Test and the Dashboard to `contentApi`; Users management; the admin dashboard.

## Code architecture (as built)

The admin content architecture is in history.md (the previous recap) and in the file comments. Paths are under `client/src/`. Changes this session:

- **Notices fade out** (`features/admin/content/useNotice.ts`):
  - `NOTICE_MS` = 3000.
  - `Notice { message, id }`.
  - `useNotice()` returns `[notice, showNotice]`. It reads `location.state.notice` (id 0). `showNotice(text)` bumps the id, so the same text twice ("Deleted card 3.") restarts the fade. An effect clears the notice after `NOTICE_MS`.
  - `AdminPageHeader` passes `message` and `fadeKey={notice.id}` to `FormStatus`.
- **`FormStatus`** (`features/auth/components/FormMessages.tsx`):
  - Optional `fadeKey?: string | number`. When given, the inner `<span key={fadeKey}>` gets `animate-fade-out-late`, the Test Mode expiry animation defined in `index.css` (3 s, fading over the last 20%).
  - The `role="status"` `<p>` always stays in the page. Without `fadeKey` (Account Settings) behavior is unchanged.
- **`components/FadingStatus.tsx`**:
  - Props: `message` and `fadeKey`. It hides the message `NOTICE_MS` after the key changes, and a new key shows it again.
  - Used by `NewCardPage` for "Card added." with `fadeKey={card.id}`.
  - The timer logic is duplicated in `useNotice` and `FadingStatus`. Claude offered to merge them; not done.
- **New Card** (`pages/NewCardPage.tsx`, `components/CardForm.tsx`):
  - The intro is "Adding a card to **{set}**.".
  - `CardForm` has an optional `heading` prop, rendered above the fields. New Card passes a `<p>` reading "Card {cardCount+1}/{MAX}" (screen readers hear "Card 5 of 30"), or "Set full ({count}/{MAX})" when the set is full.
  - After each add, `save` calls `revalidator.revalidate()` (`useRevalidator`), so the count updates without leaving the page.
  - The user set the label to `text-[13px]`.
- **`useContentForm.ts` bug fixed**: the reset effect now depends on `saved` too, so New Card clears after every add. Before, `keepIsSubmitSuccessful` kept the flag `true` and the effect only ran once.
- **Tables named by their heading**: `components/listHeading.ts` holds `ListHeadingContext` and `useListHeadingId()`. `ListPanel` provides its h2's id, and `ContentTable` sets `aria-labelledby`. The pages didn't change.
- **Row actions** (`components/RowActions.tsx`):
  - Optional `browseTo` renders a "Browse" link (`rowButtonSecondary`) before Edit and Delete. Subjects and sets have one; cards don't.
  - The name links on the row titles were kept.
  - The accessible-name space now sits outside the sr-only span in RowActions, DeleteAction and SetPage's full-set Add Card.
- **Delete buttons use the red tint**: `buttonStyles.ts` `danger` and `tableStyles.ts` `rowButtonDanger` are now `border border-red-edge bg-red-tint text-red-0 hover:border-red-0` (5.7:1). This covers row Delete, "Delete this subject/set", the dialog's confirm Delete and Delete Account.
- **Archived removed**: `ContentStatus` = `"draft" | "published"` (`features/content/types.ts`). `StatusField` has two radios in a 2-column grid. `StatusBadge` has no archived style. README, roadmap and project-overview were updated.
- **Edit titles**: `EditSubjectPage` h1 is `Edit ${subject.name}` (the user's edit), and `EditSetPage` is `Edit ${set.title}`. Edit Card stays "Edit Card". The header buttons on the subject and set pages are still "Edit Subject" / "Edit Set".
- **User edits this session** (keep them):
  - StatusField descriptions (Draft: "Only admins can view this.").
  - SubjectForm hint "The subject title. Up to … characters."; SetForm hint "The set title. Up to … characters.".
  - The New Card label size.
  - `MAX_CARDS_PER_SET` = 5 (see Open items).
- **New tests** (test-writer): `useNotice.test.tsx`, `FadingStatus.test.tsx`, `auth/components/FormMessages.test.tsx`, plus additions to `ContentPages.test.tsx` and `contentApi.test.ts`. The notice tests use fake timers through a helper that steps timers while userEvent runs (Testing Library only auto-advances Jest's fake timers, not Vitest's).

## Decisions and their reasons

- **No Archived status** (user, 2026-12-08): "I don't see any use for it", and they didn't want to engineer it on the backend. Unpublishing goes back to Draft. Claude had proposed giving Archived real behavior (history kept, no new sessions); the user rejected it. Don't re-propose it.
- **Notices fade for everyone, not only motion-safe** (user): it matches Test Mode, and an opacity fade isn't motion.
- **Table names use `aria-labelledby` on the visible h2** (user chose this over an `aria-label` prop). A context was used so the pages don't change.
- **Browse is a secondary-style row button before Edit and Delete** (user asked for "secondary"; the order was Claude's choice, not objected to).
- **Delete buttons use the red tint** (user: "keep up with our color scheme"), including the dialog confirm and Delete Account (Claude flagged it; no objection).
- **"Card N/30" is the number of the card being written** (count + 1), not the current total (user chose it). A full set says "Set full (30/30)" (Claude's wording, flagged).
- **Edit pages name the item in the h1** (user started it on Edit Subject, then asked for Edit Set to match).

## Open items

1. **`MAX_CARDS_PER_SET` is 5** in `features/content/types.ts`. The user changed it, perhaps temporarily to see "Set full" or the disabled Add Card. project-overview.md still says 30 (the user's 2026-12-08 decision). With 5, **46 tests fail** (31 in ContentPages.test.tsx, 14 in contentApi.test.ts, 1 in mockStudyData.test.ts), because the seed sets with 5 cards count as full. Ask whether to restore 30 or make 5 the real cap. If it stays at 5, update project-overview and have the test-writer adjust the tests; don't edit tests yourself.
2. **Not checked in a browser**: all of this session's UI (fades, Browse, red-tint buttons, Card N/30, Edit titles), plus the earlier admin pages, the login redirect fix, auth, Account Settings and the subject tiles.
3. Possible cleanup: merge the 3 s timer in `useNotice` and `FadingStatus`.
4. A notice sent in `location.state` shows again on Back to that page. Judged acceptable and not tested.
5. **Split the test-writer into two agents** (user asked for a note on 2026-12-08; not done): a Sonnet agent that writes the tests, and a stronger-model agent that runs them and sorts real bugs from test mistakes. This touches `.claude/agents/test-writer.md`, a new agent file, the CLAUDE.md rule and `.claude/hooks/guard-test-files.mjs`. Propose it and get approval first.
6. **Next Phase 4 steps**: switch Study, Test and the Dashboard to read published content from `contentApi` (slug URLs, history by id); Users management; the admin analytics dashboard.
7. Carried over: no "Couldn't load" states for real fetches; 404 not-found unification is deferred (don't apply without asking); the calendar's lightest green is close to an empty day; the `SubjectTile` extra details are undecided.
8. A background monitor ("live updates for artifact … TRkQafxcpZbvegNoyXXE13", the Home Page Mockup) was auto-armed when that artifact was published. It confused the user, who never asked for it, and it was stopped. Don't arm artifact watches without saying so.

## Working with this user

- Claude writes code; the user approves decisions. Propose with defaults (AskUserQuestion) and build after the OK. Small, clear requests (a button, a color) can be built directly, flagging every choice Claude made. Give a reading order when done.
- They often send new requests mid-turn and edit files themselves (this session: EditSubjectPage title, form hints, StatusField text, label size, the card cap). Re-read before editing, keep their changes, and ask when an edit of theirs looks like it might be temporary.
- **After a feature, run the `test-writer` agent.** When behavior changes mid-run, `SendMessage` the running agent. Show its code findings and fix them only with approval; never edit its tests.
- They like proof that tests can fail. Check contrast when adding colors. Verify with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()`.
- They commit themselves: one past-tense paragraph, no subject line. Run `/refresh` only when they type it.
- Explain unfamiliar tooling plainly (they asked what the agent map's "live artifact" was).

## Verification status

At the time of writing (2026-12-09, HEAD `a7fc7c6` plus uncommitted work):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes, with only the existing warning about chunks over 500 kB.
- `npm test`: **46 failed, 961 passed** (1007 tests, 33 files), all from `MAX_CARDS_PER_SET` = 5 (Open item 1). With the cap at 30, all 1007 passed earlier in the session.


---

<!-- Archived by /refresh on 2026-12-09 18:29 -->

# Session Recap

_Last updated: 2026-12-09_

Stable facts and domain rules (including the new **Admin Dashboard** rules) are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Test-writer items: [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) has nothing pending.

## Where things stand

Phase 4 (admin). This session built the **admin Dashboard** (`/admin/dashboard`). The user committed it together with the Users pages and other admin work as `ad436cb` ("Built the admin Dashboard and Users pages…"). The `MAX_CARDS_PER_SET` = 5 question from the last recap is settled: it's back to 30.

**Since that commit, another session (or the user) is mid-change in `authApi.ts`, and it's uncommitted and unfinished:**
- New `features/auth/mockStudentActivity.ts` generates per-student test and study history (`generateActivity`, `getStudentStats`).
- `AdminSummary` now has `subjectsCreated` / `setsCreated` / `cardsCreated`. `contentApi.createSubject` / `createSet` / `createCard` take a creator id, through a new `createdBy` export, and New Subject / New Set / New Card pass `user?.id`.
- authApi reads no longer `delay()`.
- At the time of writing this breaks the build (`authApi.ts(402): Cannot find name 'testScore'`) and 8 tests (`authApi.test.ts` and 2 others). **Don't "fix" this without asking**: it's someone's work in progress. Check `git status` / `git diff` first.

**Next:**
1. When that authApi work lands, the dashboard's dummy `STUDENT_ACTIVITY` (in `mockAdminData.ts`) could come from `mockStudentActivity` instead. Propose it; don't just do it.
2. The rest of Phase 4: switch Study, Test and the student Dashboard to `contentApi`; the Users profile page is still a placeholder.

## Code architecture (as built): admin dashboard

Under `client/src/features/admin/dashboard/`:
- **`types.ts`**: `StudentActivity`, `SetActivity` (with `setSlug`, `subjectSlug`), `CardMisses` (with slugs), `AdminCards` (`id, name, email, joinedAt, cardsCreated`) and `AdminDashboardSource`.
- **`mockAdminData.ts`**: `getMockAdminData(now, records)`. `records: PlatformRecords` holds the *real* students, admins and sets.
  - Dummy numbers are matched by **student name** (`STUDENT_ACTIVITY`, the 25 authApi seed names) and by **set title** (`SET_ACTIVITY`, the 7 seed sets). Anything unknown gets zero activity.
  - `CARD_MISSES` rows are dropped when their set title no longer exists.
  - `sessionTimes()` makes 182 days of calendar timestamps, never in the future.
  - `platformAverage` (68) and `questionsAnswered` (4127) are constants.
- **`rankings.ts`**: plain functions `getPlatformOverview`, `getNewestStudents`, `getMostActiveStudents`, `getPopularSets`, `getStrugglingSets` (returns `ScoredSet`), `missRate`, `getMostMissedCards`, `getCardsByAdmin`, `cardsCreatedBy(admins, adminId)`, plus `totalSessions`. Constants: `TOP_ROWS`, `ACTIVE_DAYS`, `MIN_STUDENTS_FOR_STRUGGLING`.
- **`loader.ts`**: `adminDashboardLoader` (async). `allPages()` reads every page of `authApi.listStudents` / `listAdmins` and `contentApi.listSubjects` / `listSets`, builds `PlatformRecords`, then runs the rankings. `AdminDashboardData` is in page order.
- **`components/AdminSummaryTiles.tsx`**: props `overview`, `yourCards`.
  - Grid `lg:grid-cols-[1fr_1fr_1fr_0.6fr]` (the cards tile is narrower).
  - Platform Average uses `ScoreDonut size="xl"`.
  - `Counts` is two `<dl>` groups with sr-only h2s "Students" and "Activity", and an ⓘ beside **each** label.
  - The Cards Created `<section>` has "By You" above "In Total"; numbers show above their labels via `flex-col-reverse`.
- **`components/AdminDashboardTables.tsx`**: six panels using the student `DashboardPanel`. Helpers: `PersonHead` (name links to `usersPaths.user(id)`), `ViewProfileCell` (a local copy of the Users page's, because that one needs a whole `UserSummary`), `SetCells` (links to `paths.set` / `paths.subject`), `ScoreCell` (19px bold `scoreTone` text, "—" plus sr-only "Not tested yet"), `JoinedCell` (`joinedFormat`).
  - Newest Students: Student, Email, Joined, View Profile.
  - Most Active Students: Student, Tests, Study Sessions, Joined, Last Active, View Profile.
  - Popular Sets: Set, Subject, Tests, Study Sessions, Average Score.
  - Struggling Sets: Set, Subject, Average Score, Students Tested, Tests.
  - Most Missed Questions: Question, Set, Subject, Answers, Miss Rate ("29 of 46" underneath).
  - Cards Created by Admins: Admin, Email, Cards Created, Joined.
- **`page/AdminDashboard.tsx`**: h1, tiles (`yourCards` from `useAuth()` + `cardsCreatedBy`), calendars "Study Session Activity" and "Test Taking Activity" (titles are the user's edit; `perLevel={2}`, `totalNoun` gives "study sessions" / "tests taken"), the six tables, then an Account Settings link. The route is in `router/AdminRoutes.tsx`.

Shared changes:
- `DashboardPanel.tsx` now exports `Columns` (moved from DashboardTables).
- `ActivityCalendar` has optional `perLevel` (level = `min(ceil(count/perLevel), 4)`) and `totalNoun`. With `totalNoun` there's no streak text, and the bottom-left reads "483 tests taken in 26 weeks". Students are unchanged.
- `ScoreDonut` has an `xl` size (`size-36`, `text-3xl`).

## Decisions and their reasons

- **Cards, not subjects/sets, measure admin output** (user: subjects and sets don't matter without cards). Rejected: counting subjects and sets.
- **Popular Sets rank by tests + study sessions combined** (user picked this over a sort toggle or two separate tables). Its Total column was later removed (user); Average Score replaced it.
- **Real people and content, dummy activity**: needed so names and sets can link. Consequence: only 7 seed sets, so the set tables show 7 rows or fewer.
- **Set and subject links go to admin content pages**, not Study (admins are denied Study).
- **Struggling Sets needs at least 3 students tested** (Claude's choice, flagged; no objection), so one bad score doesn't top the list.
- **Most Improved removed** (user). Don't re-add it.
- **Per-label ⓘ** on the counts, not one per group (user: the grouped ones crammed several definitions together).
- **Platform calendars show the total, not streaks**, in the bottom-left corner (user moved it there from the header).
- **The bottom table is titled "Cards Created by Admins"** (user: "Cards by Admin" sounded vague; they briefly tried "Created Cards").
- **Cards tile:** "By You" on top, "In Total" below (user asked for this order; the labels are Claude's). The last-card-added date was replaced by Joined, because accounts don't store it.
- **Dummy admin names never use the user's real name** (Claude used it once by mistake and replaced it).

## Open items

1. **The authApi work in progress** (see Where things stand): build and 8 tests failing. Not ours.
2. **Not checked in a browser**: the whole admin dashboard, plus everything listed in history (admin content polish, auth, Account Settings, subject tiles).
3. Carried over:
   - The 3 s timer is duplicated in `useNotice` and `FadingStatus` (offered merging; not done).
   - A notice in `location.state` shows again on Back (judged acceptable).
   - **Split the test-writer into two agents** (user asked for a note on 2026-12-08): a Sonnet writer and a stronger-model runner/triager. It touches `.claude/agents/test-writer.md`, a new agent, CLAUDE.md and `.claude/hooks/guard-test-files.mjs`. Propose first.
   - No "Couldn't load" states for real fetches. 404 unification is deferred. The calendar's lightest green is close to an empty day. The `SubjectTile` extra details are undecided.
   - Don't arm artifact watches without saying so.

## Working with this user

- Claude writes code; the user approves decisions. For a new feature, propose with defaults (AskUserQuestion), then build. Clear lists of small changes (like this session's 8-item list) can be built directly, flagging every choice Claude made. Give a reading order when done.
- They send requests mid-turn and edit files themselves. This session they edited the calendar titles and the panel title, and another session edited authApi/Users in parallel. Re-read before editing, keep their changes, and ask when one looks temporary. **Parallel sessions happen**: when unrelated files change, say so and don't touch them.
- Their messages can be terse or garbled ("replace make cards created panel thinner", "add students table"). Ask when it's ambiguous; when it's guessable, state the reading you chose.
- **After a feature, run the `test-writer`**, and `SendMessage` it about every mid-run change (including the user's own edits). Show its findings; never edit its tests. The user must approve its Bash prompts, so mention when it's waiting.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()`. Check contrast for colors: scoreTone's red-100 needs 19px bold.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes the message when asked. Run `/refresh` only when they type it.

## Verification status

At the time of writing (2026-12-09, HEAD `ad436cb` plus someone's uncommitted authApi work):
- `npx tsc -p .`: passed on the first run, but the build's type check then failed on `authApi.ts(402): Cannot find name 'testScore'` (files were changing while the checks ran).
- `npm run lint`: passes.
- `npm run build`: **fails** (the `testScore` error above).
- `npm test`: **8 failed, 1340 passed** (1348 tests, 44 files), all from the in-progress authApi work. At commit time, everything passed (1348/1348), the build included.


---

<!-- Archived by /refresh on 2026-12-09 23:24 -->

# Session Recap

_Last updated: 2026-12-09_

Stable facts and domain rules are in [project-overview.md](project-overview.md). It now has **Admin Users** and **Mock APIs** sections. Older recaps are in [history.md](history.md). Test-writer items: [test-todos.md](test-todos.md).

**Start with [current-feature.md](current-feature.md).** It holds the full plan, the user's decisions and the remaining slices for the feature in progress, the **admin user profile pages**.

## Where things stand

Phase 4 (admin). Committed so far: content management, the admin Dashboard and the Users list (`ad436cb`). Two sessions ran in parallel today: one built the admin Dashboard, the other the Users page and its follow-ups.

**Uncommitted now:** the Users follow-ups and **slice 1 (data) of the profile pages**:
- `features/auth/mockStudentActivity.ts`;
- the `authApi` profile calls;
- `contentApi` counting subjects, sets and cards per creator.

The authApi work that the previous recap called "someone's in-progress work, don't touch" is **this feature**, planned and approved by the user. It's no longer a mystery.

**Next:**
1. Slice 2, the admin profile page (read-only, with subjects/sets/cards created).
2. Slice 3, the student profile page (stats, test history, edit profile, send reset link, delete).
3. Then the `test-writer`. It must also fix the 8 tests slice 1 broke (listed in current-feature.md).

After that, the rest of Phase 4: switch Study, Test and the student Dashboard to `contentApi`.

## Code architecture (as built)

Admin Dashboard internals (`features/admin/dashboard/`: `mockAdminData.ts`, `rankings.ts`, `loader.ts`, `AdminSummaryTiles`, `AdminDashboardTables`) are described in the archived recap at the end of history.md. Users and profile code:

- **Users list** (`features/admin/users/`):
  - `listParams.ts`: `UsersQuery`, `SORT_OPTIONS` (6 per list), `parseUsersQuery`, `toSearchParams` (defaults omitted), `sortValue` ("name:asc").
  - `loaders.ts`: `usersLoader` reads the URL and returns `{options, students|admins: page 1}`. `userLoader` calls `getUser` and 404s.
  - `pages/UsersPage.tsx`:
    - `setSearchParams(..., { replace: true })`.
    - `searching` comes from `useNavigation()` on the same path.
    - The tables are keyed by the search string.
  - `components/UsersToolbar.tsx`:
    - A Students|Admins `aria-pressed` group, a search box and a "Sort by" select.
    - The search debounce is `SEARCH_DELAY_MS` = 300.
    - The box follows URL changes it didn't make (the `urlQuery` state).
  - `StudentsTable` / `AdminsTable` pass `loading: list.loading || searching` to `ListPanel`.
  - `userCells.tsx` holds the shared Name, Email, Joined and View Profile cells. `paths.ts` exports `usersPaths`; `joinedFormat.ts` formats join dates.
- **`ListPanel`** (`features/admin/content/components/ListPanel.tsx`) overlays the shared `Spinner` while `list.loading`. Content lists get it too.
- **authApi** (`features/auth/authApi.ts`):
  - Users list: `listStudents` and `listAdmins` take `{query, sort, direction, page}`, built on `listByRole`. `getUser` returns either kind.
  - Profiles: `getStudentStatsFor`, `listStudentTests`, `updateStudent`, `sendStudentPasswordReset`, `deleteStudent(adminId, adminPassword, id)`.
  - Seeds: `SEED_STUDENTS` (activity numbers copied from the admin dashboard's `STUDENT_ACTIVITY`) and `SEED_ADMINS`; `seedMockUsers()`, `resetMockAccounts()`.
  - Reads don't `delay()`.
  - Details are in current-feature.md.
- **contentApi**: `createdBy(id)` and `cardsCreatedBy(id)`, with an optional creator id on `createSubject`, `createSet` and `createCard`. `paginate` is exported.
- **Navbars**: there's no Account link (`StudentNavBar`, `AdminNavBar`). Both Dashboards end with an Account Settings button.
- **New Card** (`NewCardPage` + `CardForm` + `FormShell`):
  - On a full set the form is disabled: a `<fieldset disabled>` holds the fields, and Save is aria-disabled.
  - "Set Full (N/MAX)" shows in `text-green-0` (user asked for light green).
  - `MAX_CARDS_PER_SET` is back to 30.
  - `authStyles.input` has disabled styles.
- **Delete Account** shows admin-specific wording for admins (`DeleteAccountSection.tsx`), the user's text. The confirm dialog still mentions test history for admins too. Claude flagged it; no answer.

## Decisions and their reasons

- **Profile-page decisions** (data source, reset link, password-confirmed delete, layout): see current-feature.md. Don't re-ask.
- **Users URL state replaces history entries**: the user wanted Back to leave the page rather than step through searches. Rejected: keeping filters out of the URL entirely; pushing entries.
- **Sort is one 6-option menu**: the user switched from a field menu with a separate ↑/↓ button.
- **Search covers names only**, typed live (300 ms). Rejected: also matching email; searching on Enter.
- **Students-only and admins-only lists**, not mixed (admins have no score).
- **Seed accounts live in `authApi`** (user), so they can log in (`first.last@example.com` / `password123`). Emails have their accents stripped (user).
- **Mock reads don't delay**: the delays froze `/admin/dashboard` for about 1.6 s and broke Back. **A global spinner in `MainContent` is deferred to the backend** (user). Claude advised against replacing the `<Outlet>` with a spinner, because it would unmount the Users search box.
- **Full-set New Card form is fully disabled**, not just refused by the API (user).
- **The Account link was removed from both navbars** (user).

## Open items

1. **Profile pages, slices 2–3**, then the test-writer (current-feature.md).
2. **8 failing tests from slice 1** (scores now computed, admin shape, `createSet`'s 3rd argument). The test-writer updates them.
3. **Tests that fail only in full runs** (pages appear later than the tests wait): ContentPages "admin nav › opens the Subjects page from the nav", AdminDashboard "opens from /admin", 2 TestPages tests. Each passes alone. Fixing them changes tests, so ask the user before sending them to the test-writer.
4. ~~Split the test-writer~~ **Done (2026-12-09, another session):** `test-writer` (Sonnet) writes; `test-runner` (Opus) reviews, runs, triages and owns test-todos.md. See CLAUDE.md. Today the old test-writer broke its rules once (it edited a test with a Python script); the runner's Bash rules are the same, so watch for it.
5. The admin dashboard's `STUDENT_ACTIVITY` could come from `mockStudentActivity`, so there's one copy. Propose it; don't just do it.
6. test-todos.md, open items:
   - "Cards by Admin" renamed (dashboard work).
   - The old dashboard failures: they pass now; ask before ticking.
   - An invalid `?dir=` is treated as missing. Claude suggested leaving the behavior and ticking it.
7. **Nothing from today has been checked in a browser**: the Users page, toolbar, spinner, New Card disabled state and the admin dashboard.
8. Carried over:
   - The 3 s timer is duplicated in `useNotice` / `FadingStatus`.
   - A notice in `location.state` shows again on Back.
   - No "Couldn't load" states.
   - 404 unification deferred.
   - The calendar's lightest green is close to an empty day.
   - `SubjectTile` extras undecided.
   - `ProfileSection` keeps its own copy of `joinedFormat`.
   - Don't arm artifact watches without saying so.

## Working with this user

- Claude writes code; the user approves decisions (memory: review piece by piece). For a feature, ask with defaults (AskUserQuestion), then build **in slices**, pausing after each with a reading order. When they say "continue", build the next slice. Small clear requests can be built directly, flagging every choice Claude made.
- They send messages mid-turn and edit files themselves (today: empty-state wording "There are no students named …", "Set Full" capitalization, a Create Admin rename they then reverted). Re-read before editing and keep their changes. **Parallel sessions happen**: say so when unrelated files change, and don't touch them.
- Terse or ambiguous messages: when it's guessable, say which reading you chose. Otherwise ask (as with "remove search filters … in browser history").
- **After a feature, run the `test-writer`, then the `test-runner` with its report** (CLAUDE.md), and `SendMessage` whichever is running about every change made mid-run. Show its findings and fix them only with approval; never edit its tests. Mention when it's waiting on a permission prompt.
- Verify with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()`. Check color contrast (scoreTone's red-100 needs 19px bold).
- They commit themselves: one past-tense paragraph, no subject line. Run `/refresh` only when they type it; it can't be started by Claude.
- Explain causes plainly before fixing (e.g. why Back seemed stuck), and give a recommendation rather than a survey.

## Verification status

At the time of writing (2026-12-09, HEAD `ad436cb` plus uncommitted work):
- `npx tsc -p .`: passes.
- `npm run lint`: passes.
- `npm run build`: passes (only the existing >500 kB chunk warning).
- `npm test`: **8 failed, 1340 passed** (1348). All 8 are from slice 1, as expected (see Open item 2). Occasionally 2–5 more of the timing failures in Open item 3 appear.


---

<!-- Archived by /refresh on 2026-12-09 23:59 -->

# Session Recap

_Last updated: 2026-12-09 (evening)_

Stable facts and domain rules are in [project-overview.md](project-overview.md); it covers Admin Users, profiles, Mock APIs and the two-step testing. Older recaps are in [history.md](history.md). Test items: [test-todos.md](test-todos.md). **The status block at the top of [current-feature.md](current-feature.md) says exactly where the profile work stopped.**

## Where things stand

Phase 4 (admin). Committed: content management, the admin Dashboard and the Users list (`ad436cb`). **A lot is uncommitted.** This session's work is:

- **Admin user profile pages** (`/admin/users/:userId`): all slices are built, with the user's revisions.
- **The Study/Test subject list pages.**

Parallel sessions also changed things today (uncommitted):

- admin content search and sort (`ListToolbar`, sorting in `contentApi`);
- "Name" wording on the content forms;
- the test-writer/test-runner split;
- other edits in Test files.

The session ended on the user's **usage limit**. The test-writer run for the last 3 fixes was cut off partway through.

**Next:**
1. Run the **test-writer** again for the last two code fixes (brief below), then the **test-runner** with its report (CLAUDE.md).
2. Check the `TestResults.tsx` build error (Verification).
3. The user commits.
4. Later in Phase 4: switch Study, Test and the student Dashboard to `contentApi`.

**Brief for the re-run:**
- `validation.ts` has `Whose = "own" | "other"`:
  - `validateName(name, "other")` → "Enter a name.".
  - `validateConfirmPassword(p, c, "other")` → "Confirm the password.".
  - The student Profile and Password forms pass "other". Everything else keeps "your".
  - Update 2 UsersPages tests: "student profile › Profile › checks the fields on submit…" and "› Password › shows the Account Settings messages…".
- `useAuthForm` returns `reset()`. `DeleteStudentSection` and `DeleteAccountSection` call it on the `<dialog>`'s `onClose` (Cancel, Esc, backdrop), so reopening shows an empty password and no error.
- The grid in `StudentProfile.tsx` is now `lg:grid-cols-[3fr_2fr]` (layout only).
- Check that Study/Test tests still match the user's edit: `SubjectCard`'s button now reads **"Browse"**, not "View Sets" (its aria-label is still "View {name} sets").
- The runner should tick these test-todos items: "your" wording, Delete dialog keeps its password, panels on phones.

## Code architecture (as built this session)

- **Study/Test subject lists** (`features/study/`, `features/test/`):
  - Routes: an index route (`subjectsLoader` in `study/page/loaders.ts` → `{ subjects }`) renders `StudyHome` / `TestHome`. `:subjectId` (no longer optional; `subjectLoader` has no first-subject fallback) renders `Study` / `TestPicker`.
  - `StudyHome` has the Study intro (guest/student wording). `TestHome` has the Test intro plus the **3 test rules** (moved off `TestSetup`).
  - Both render `components/SubjectList` → `SubjectCard`: name link, description, "N sets · M questions", and a button.
  - Subject pages start with `components/SubjectHeader`: an "All Subjects" back link (user's capitalization), the subject name as the h1, the description and counts. There's no Study/Test intro there.
  - `SubjectLayout` selects nothing when there's no `:subjectId`.
  - `SubjectSidebar`'s "SUBJECTS · N" header is a link to `/study` or `/test` and never has `aria-current`. A subject the user expanded stays expanded when they go back to the list (the layout stays mounted).
- **TestSetup** (`test/page/TestSetup.tsx`): from `xl`, the left column is `flex-col justify-between gap-6`. The timer form keeps its natural height and sits at the bottom, level with the Track Record; the extra space goes under the description. The user has edited this file since.
- **Profiles** (`features/admin/users/`):
  - `loaders.ts`: `UserData` = `{ user: AdminSummary } | { user: StudentSummary; stats; tests }`. Students also get `getStudentStatsFor` and `listStudentTests(id, 1)`.
  - `pages/UserProfilePage.tsx`: the `AdminPageHeader` shows only the title and the back link. It branches on `"stats" in data`. `StudentProfile` is keyed by id.
  - `components/ProfileStats.tsx`: a `<dl>` with `variant` `"tiles"` (admin) or `"flat"` (student: `lg:divide-x`, 2 columns without lines below lg).
  - `components/AdminProfile.tsx`: tiles, then a full-width Profile panel with the Name, Email and Joined `<dl>` (from the user's mockup `docs/mockups/revisions/admin/admin-admin-profile.png`). The user widened the gap (`gap-x-48`).
  - `components/StudentProfile.tsx`:
    - Order: flat stats → `StudentTestHistory` → grid(`StudentProfileSection`, `StudentPasswordSection`) → `DeleteStudentSection`.
    - `StudentTestHistory`: ListPanel + ContentTable with `actions={false}` (a new ContentTable prop) + usePagedList.
    - `StudentProfileSection`: `useAuthForm` → `updateStudent`, then `useRevalidator().revalidate()`, then "Saved.". Join date at the bottom. `autoComplete="off"`.
    - `StudentPasswordSection`: new + confirm → `setStudentPassword`, then "Password changed.".
    - `DeleteStudentSection`: dialog with "Your password" → `deleteStudent(admin.id, …)`, then `useNavigateWithNotice(usersPaths.users, "Deleted {name}.")`.
  - `lastActive.ts`: `formatLastActive(at, now?)` → Never / Today / Yesterday / N days ago (<30) / "Oct 30, 2026". Counts calendar days.
  - `UsersPage` now passes `useNotice()` to its header.
- **authApi**:
  - `StudentTest` has `subjectName` and `setTitle` (looked up from `SUBJECTS`; fallbacks "Unknown subject" / "Unknown set").
  - New `setStudentPassword(id, pw)`.
  - `sendStudentPasswordReset` is kept but **unused**.
- **Forms:** `useAuthForm` has `reset()`. `validation.ts` has `Whose`.

## Decisions and their reasons

- **/study and /test open on a list of subjects**, not the first subject, with nothing active in the sidebar (user).
  - The cards look like SetCard, chosen over a 2-column grid of tiles.
  - The subject page has a back link and no intro (rejected: keeping the intro on every subject page).
  - The sidebar header link: Claude's reading of "subjects in the sidebar should be hyperlinked"; the user didn't object.
- **The test rules show only on /test**, not on each set's test setup page. The user's reason: once you've read them, you know them. Rejected: a "How tests work" link on the setup page.
- **Timer panel at its own height**, bottom-aligned with the Track Record. The user disliked it stretching. Claude used `justify-between` instead of the max-height the user mentioned, because a max height wouldn't keep the bottoms aligned.
- **Profile layout** follows the user's mockup and later requests:
  - no line under the title for either role;
  - an admin's email and join date in the Profile panel; a student's join date at the bottom of their Profile form;
  - student stats flat with dividers, admin stats as tiles.
- **The admin sets a student's password directly** (user). This reverses the earlier "send reset link, admin never sets it" decision. Replacing was chosen over keeping both.
- **Test History set/subject names are plain text**, not links: admin content URLs use slugs, which change on rename.
- **Neutral wording on admin-about-student forms** ("Enter a name.", "Confirm the password."). Delete dialogs **clear on close**, Delete Account's included. **Profile/Password stack below lg** (user approved all three).
- Earlier decisions still stand (details in history.md):
  - Users URL state replaces history entries.
  - Sort is one 6-option menu; search is names only, live at 300 ms.
  - Separate student and admin lists.
  - Seed accounts live in `authApi` (`first.last@example.com` / `password123`, accents stripped).
  - Mock reads don't delay; the global spinner is deferred to the backend.
  - The full-set New Card form is disabled.
  - No Account link in the navbars.

## Open items

1. **Test re-run + test-runner** for the last fixes (brief above). Then the user commits.
2. **Build broken by someone else's edit:** `test/components/TestResults.tsx:261`, unused `empty` prop in `ReviewGroup`. It's not from this session (likely the user or a parallel session mid-edit). Ask before touching it.
3. **Known failing tests:**
   - the 2 UsersPages "your"-wording tests;
   - possibly half-edited tests from the cut-off writer run;
   - test-todos.md mentions unused `statLabels`, `asAdmin` and `gate` in UsersPages.test.tsx (~line 1290).
4. **Tests that fail only in full runs** (timing): ContentPages "admin nav › opens the Subjects page", AdminDashboard "opens from /admin", TestPages "compares a retake…" / "accepts a custom duration…" / "opens an attempt's questions…", StudySessionPage "every card retired…". Each passes alone. Ask before sending them to be fixed.
5. **Admin dashboard data:** its `STUDENT_ACTIVITY` could come from `mockStudentActivity` (one copy). Propose this; don't just do it.
6. **test-todos.md open items:**
   - "Cards by Admin" renamed;
   - old dashboard failures (ask before ticking);
   - invalid `?dir=` (suggest ticking);
   - "Extra 10" sorts before "Extra 2" (no `numeric: true`);
   - a later title → name field rename;
   - the Unknown subject/set fallback (leave).
7. **Nothing from today has been checked in a browser**: the Users page, profiles, the Study/Test lists, the TestSetup layout, the admin dashboard.
8. **Carried over:**
   - the 3 s timer is duplicated in `useNotice` / `FadingStatus`;
   - a notice in `location.state` shows again on Back (now also "Deleted {name}." on Users);
   - no "Couldn't load" states;
   - 404 unification deferred;
   - the calendar's lightest green;
   - `SubjectTile` extras undecided;
   - `ProfileSection` keeps its own `joinedFormat`;
   - the Delete Account dialog mentions test history for admins too (flagged; no answer);
   - don't arm artifact watches without saying so.
9. **From the admin content search/sort session** (parallel, 2026-12-09):
   - **Student-side search** for subjects and sets: to build (user asked for admins first). Reuse `SearchBox` / `ListToolbar` from `features/admin/content/components/`, or move them to `components/ui/` if students need them.
   - **Users toolbar should reuse `ListToolbar`** (`UsersToolbar` duplicates the search box, the 300 ms wait and the sort select). Do it after the profile work is committed; the Students | Admins toggle and the URL state stay in `UsersToolbar`.
   - **Set `title` → `name` field rename** (user decided, waiting for the profile work to be committed): `FlashcardSet` / `SetSummary` / `SetInput` `.title`, the `SetSort` key `"title"`, and `setTitle` → `setName` (admin dashboard, test history, authApi). About 35 source and 17 test files; plan it in slices. The visible wording already says "Name".
   - Content search and sort haven't been checked in a browser (including how the toolbar wraps on narrow screens).
   - **Natural sorting is in** (user's choice, end of session): `sortRows` in contentApi.ts uses `localeCompare` with `numeric: true`, so "Extra 2" comes before "Extra 10". Tick the "Extra 10" item in test-todos.md. **Not yet tested:** run the test-writer, then the test-runner, for it. ContentPages "pages a subject's sets" still expects the old order.
   - **14 ContentPages tests fail on button labels:** the pages now say "Add card", "Add set" and "Edit subject" (lowercased in the working tree by the user or the other session), and the tests look for "Add Card" and the others. Ask the user whether the lowercase is intended before the tests are updated.

## Working with this user

- Claude writes the code; the user approves decisions (memory: review piece by piece). For a feature:
  - Ask with defaults (AskUserQuestion), then build **in slices**, pausing after each with a reading order.
  - "Continue" / "proceed" means build the next slice.
  - Small clear requests can be built directly, flagging every choice Claude made.
  - When a request reverses an earlier decision, say so in one line and ask only what's actually unclear (as with the password: replace or keep both).
- They edit files mid-session (today: "All Subjects", "Browse", `gap-x-48`, the side-by-side grid, TestSetup). Re-read before editing and keep their changes. Point out problems in their edits (e.g. a missing breakpoint) instead of silently fixing them.
- **Parallel sessions happen**: say so when unrelated files change or break, and don't touch them.
- They send mockup screenshots (`docs/mockups/revisions/...`) and screenshots of the running app. Follow them closely, and note anything they leave open (e.g. the student header).
- Terse or ambiguous messages: when it's guessable, state which reading you chose; otherwise ask.
- **Testing:**
  - After building, run the `test-writer`, then the `test-runner` with its report.
  - `SendMessage` the one that's running about mid-run changes.
  - Show their findings and fix them only with approval; never edit their tests.
  - Background agents can die on the user's usage limit; record what was left.
- **Verify** with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()`. Check color contrast (scoreTone's red-100 needs 19px bold).
- They commit themselves: one past-tense paragraph, no subject line. `/refresh` runs only when they type it.
- Explain causes plainly, and give a recommendation rather than a survey.

## Verification status

At the time of writing (2026-12-09 evening, HEAD `ad436cb` plus a lot of uncommitted work):
- `npx tsc -p .`, `npm run lint` and `npm run build` all **fail on one error**: `src/features/test/components/TestResults.tsx(261,3)`, `'empty' is declared but its value is never read`. This isn't from this session (Open item 2). Before it appeared, all three passed for every file touched this session.
- `npm test`: not run in full at the end. The last full run (the first profile test-writer run) passed 1528/1528. Since then, the 2 "your"-wording UsersPages tests fail by design until the re-run updates them.


---

<!-- Archived by /refresh on 2026-12-10 13:25 -->

# Session Recap

_Last updated: 2026-12-09 (late evening)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). It covers admin content search and sort, Admin Users, profiles, mock APIs and the two-step testing. Older recaps are in [history.md](history.md); the previous one, archived just before this, has the full profile/Study-list architecture. Test items are in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) still describes the profile feature, which is now **committed**; treat it as history.

## Where things stand

Phase 4 (admin). **Committed as `c8b4155`:**
- admin user profile pages;
- Study/Test subject lists;
- admin content search and sort;
- "Name" wording on the content forms;
- the test-writer/test-runner split.

**Uncommitted since then:**
1. **Natural name sorting** (this session, done and tested): `sortRows` in `content/contentApi.ts` uses `localeCompare` with `{ sensitivity: "base", numeric: true }`. The test-writer and test-runner found no code issues, and the "Extra 10" to-do is ticked.
2. **Student-side search and sort: a parallel session is building it now. Don't touch its files.** So far:
   - `SearchBox` and `ListToolbar` moved from `features/admin/content/components/` to `components/ui/`;
   - `SortOption` / `sortValue` moved to `components/ui/sortOptions.ts`;
   - new `hooks/useListQuery.ts` and `features/study/listQuery.ts`, with `SUBJECT_LIST_SORTS` and `SetListSort = "name" | "questions"`;
   - `study/components/SubjectList.tsx` changed;
   - small edits to `contentApi.ts` and the admin content pages.
3. Test files edited by other runs, and `TestResults.tsx` edits.

**Next:**
1. When the student search lands (its own test run moves `SearchBox.test.tsx`), the user commits.
2. **Users toolbar reuse:** make `UsersToolbar` use `ListToolbar`. The user asked for this note. Propose it first.
3. **Set `title` → `name` field rename** (user decided; it was waiting for the profile work, which is now committed). Plan it in slices:
   - `FlashcardSet` / `SetSummary` / `SetInput` `.title`, and the `SetSort` key `"title"` (admin) → `"name"`;
   - `setTitle` → `setName` in the admin dashboard types and tables, `mockAdminData`, authApi's `StudentTest` and `StudentTestHistory`.
   - About 35 source files and 17 test files. Wait until the student-search session is done, because it touches the same lists.
4. ~~Later in Phase 4: switch Study, Test and the student Dashboard to `contentApi`.~~ **Deferred to the backend** (user, 2026-12-10): functionality gets wired up when the backend is built.

**To-do before the backend** (user's list, 2026-12-10; start here in the next session, in this order):
1. **Finish the search/sort feature:** student search and sort on all four student lists, plus admin Subjects/Sets search and sort moved into the URL. Built, and both test agents have run: the full suite has 1692 passing and 1 failing, and tsc is clean. Fixes still waiting for the user's approval (details in test-todos.md, section 2026-12-10):
   - **SearchBox: clearing the box while the previous search is still loading gets lost** (`components/ui/SearchBox.tsx:49`). The URL keeps the old `?q=` until the loader finishes, so the box fills back in with "sql". This is the 1 failing test. Suggested fix: skip only when the text equals both `query` and the last search sent, and set `sent.current = query` when the box follows the URL.
   - **Page buttons keep working while a new search or sort loads.** Their result gets replaced by the new page 1. Suggested fix: disable them while `searching`.
   - **Sidebar set links read "Closures4 questions"** (`SubjectSidebar.tsx:126-129`). Add a space or a screen-reader-only separator after the title.
   - **project-overview.md** still says admin search and sort are page state, and doesn't describe the student lists' search and sort. Update it.
   - Then the user commits.
2. **Must-do placeholders:**
   - **404 pages:** both catch-all routes (`router/PublicRoutes.tsx` and `router/AdminRoutes.tsx`, `path: "*"`) still render `<div>404: page not found</div>`. Point them at the existing `RouteError` / `notFound` design (the "404 unification" item).
   - **/unauthorized** (`PublicRoutes.tsx`) renders `<div>unauthorized</div>`. Admins land there from student-only pages. Build a real page.
3. **Set `title` → `name` field rename** (Next item 3 above). Do it before the backend, because the schema will copy the frontend types.
4. **Browser pass on every page not yet checked:** Users, profiles, the admin dashboard, the Study/Test lists, TestSetup, and the new toolbars on narrow screens (do they wrap well beside the headings?).
5. **`UsersToolbar` → `ListToolbar`** (Next item 2 above).
6. **The user decides:**
   - **Account status controls** (roadmap, User Management: e.g. suspend a student). Not asked for so far; drop it or plan it.
   - **Resources search:** the roadmap's "Add resource filtering or search". `ListToolbar` is now shared, so this would be quick.
- **Left for the backend:** wiring Study/Test/Dashboard to `contentApi`; the global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` vs `mockStudentActivity`).
- Note: `docs/devnotes/roadmap.md` has no boxes ticked, even for built work, so it isn't a reliable status list.

## Code architecture (as built): admin content search and sort

- **`content/types.ts`**:
  - `SortDirection`, `SubjectSort = "name" | "sets"`, `SetSort = "title" | "cards"`;
  - `ListOptions<Sort> = { query, sort, direction }`;
  - `DEFAULT_SUBJECT_OPTIONS` / `DEFAULT_SET_OPTIONS` (no search, A–Z).
- **`content/contentApi.ts`**:
  - `listSubjects(page, options = DEFAULT…)` and `listSets(subjectId, page, options = DEFAULT…)` filter (`matchesQuery`: substring of the trimmed query, ignoring case), then sort (`sortRows(rows, name, count | null, direction)`), then `paginate`.
  - Loaders and the admin dashboard's `allPages` call them without options.
- **`admin/content/usePagedList.ts`**:
  - `usePagedList<T, O extends object = Record<string, never>>(initial, fetchPage(page, options), initialOptions)`.
  - It returns `options` (last requested; the select shows it at once), `shownOptions` (what the shown page answers; used by "No subjects match "x"."), `update(change)` (merges, then fetches page 1), and `goTo` / `onPage` / `reload` (keep the options, via a ref).
  - Cards and Users don't pass options.
- **`SearchBox`** (now in `components/ui/`): keeps its own text and calls `onSearch(trimmed)` after `SEARCH_DELAY_MS` = 300. A `sent` ref skips repeats, and `useEffectEvent` always calls the latest `onSearch`.
- **`ListToolbar`** (now in `components/ui/`): `flex justify-end`, with the SearchBox, then a "Sort by" select styled like Users' (`input w-52`, chevron).
- **`ListPanel`**: `announceCount` puts `aria-live="polite"` on the count.
- **Pages**: `SubjectsPage` and `SetsList` in `SubjectPage` wrap toolbar + panel in `flex flex-col gap-6`. Menus: `SUBJECT_SORTS` / `SET_SORTS` in `admin/content/sortOptions.ts`.
- **Forms**: both use `nameRules` (`titleRules` is gone), label "Name", hints "The subject name…" / "The set name…". API errors say "…with this name…".
- **Test agents**:
  - `.claude/agents/test-writer.md` (`model: sonnet`): writes tests, then one check run that fixes only mechanical errors, at most 3 rounds. It leaves failing values for the runner.
  - `.claude/agents/test-runner.md` (`model: opus`): reviews and fills gaps, runs `tsc`, the feature tests and the full suite, judges each failure, and is the only one that writes test-todos.md.
  - `.claude/hooks/guard-test-files.mjs` takes `writer` or `runner` (no argument means writer).

## Decisions and their reasons

- **Content search is page state, not in the URL** (user picked this over Users-style URL state).
- **Search matches names only, within one list** (user): a match is always visible in the row. Rejected: also searching descriptions; a global set search on the Subjects page.
- **No Draft/Published filter for now** (user: search only).
- **Toolbar above the panel, right-aligned like Users** (user's mockup request). Search first started in ListPanel's header and was moved.
- **Default sort Name A–Z, count ties by name A–Z** (user). Creation order is gone. "Most …" comes before "Fewest …" in the menus (Claude's choice, flagged; no objection).
- **Natural number order in names** (user: "alphabetized by letter first, numbers naturally sorted").
- **"Name" everywhere, not "Title"** (user tried "Title" first, then reversed it). The field rename waits for the parallel sessions, as the user chose over editing their files mid-work.
- **Dummy dashboard data stays until the backend** (Claude's recommendation; the user moved on). `loader.ts` is the only place to swap it, and SQL aggregates will replace the counting in the frontend.
- **Test split** (user): Sonnet writer, Opus runner. The writer fixes only mechanical errors, the runner reviews and fills gaps, and only the runner writes to-dos.
- Earlier decisions (profiles, Study/Test lists, Users URL state…): see the previous recap in history.md and project-overview.md.

## Open items

1. **Button labels:** the admin content pages say "Add card", "Add set", "Edit subject" (lowercased by the user or a parallel session). The user said to **leave it for later**. ContentPages tests already use the lowercase, so nothing fails.
2. **Natural sort edge cases: settled, keep as is** (user, 2026-12-10). Names starting with a digit ("3D Graphics") sort before letters, and "Week 01" equals "Week 1". Don't raise them again. Have the next test-runner tick both items in test-todos.md (only the runner writes there).
3. **Not checked in a browser:**
   - content search and sort, including how the toolbar wraps on narrow screens;
   - also everything listed in the previous recap (Users page, profiles, Study/Test lists, TestSetup, admin dashboard).
4. **Tests that fail only in full runs** (timing): ContentPages "admin nav › opens the Subjects page", AdminDashboard "opens from /admin", several TestPages tests, StudySessionPage "every card retired…". Each passes alone. Ask before sending them to be fixed.
5. **test-todos.md still open:**
   - invalid `?dir=` (suggest ticking);
   - old dashboard failures (ask);
   - the two "Pending" content-search items (the follow-up says they're done, so tick them);
   - "Unknown subject/set" fallback (leave);
   - the Results button's screen-reader name losing its space (TestHistory.tsx:301);
   - "Browse" missing from SubjectCard's accessible name;
   - a stale userCells comment.
6. **Admin dashboard `STUDENT_ACTIVITY`** could come from `mockStudentActivity`. Propose this; don't just do it. The user leaned toward leaving it for the backend.
7. **Phase 4 roadmap items not built:**
   - account status controls (suspend);
   - role management (may be dropped: admins are only made through Create Admin Account);
   - card search.
   **Phase 5:**
   - "Couldn't load" + retry states;
   - API request and response types;
   - 404 unification;
   - responsive checks.
8. **Carried over:**
   - the 3 s timer duplicated in `useNotice` / `FadingStatus`;
   - a `location.state` notice shows again on Back;
   - the calendar's lightest green;
   - `SubjectTile` extras;
   - `ProfileSection`'s own `joinedFormat`;
   - Delete Account mentions test history for admins;
   - don't arm artifact watches without saying so.

## Working with this user

- Claude writes the code; the user approves decisions (memory: review piece by piece).
  - For a feature: ask with defaults (AskUserQuestion), then build in slices, pausing after each with a reading order. "Continue" means build the next slice.
  - Small clear requests can be built directly, flagging every choice Claude made.
  - When a request reverses an earlier one (Title → Name), say so in one line, ask only what's unclear, and tell any running agent to stop.
- They edit files mid-session and run **parallel sessions** (three today). Re-read before editing and keep their changes. Say when unrelated files change or break, and never edit another session's in-progress files without asking.
- They send mockups (`docs/mockups/revisions/...`). Follow them, and say when a mockup doesn't show the thing asked about (the search mockup showed no toolbar).
- Explain unfamiliar terms with a concrete example (they asked what "natural number sorting" meant; a before/after table worked).
- **Testing:**
  - Run the test-writer, then the test-runner with the writer's full report and the same brief.
  - `SendMessage` whichever is running about every change. Show their findings and fix code only with approval; never edit their tests.
  - Say when an agent is waiting on a permission prompt.
- **Verify** with `npx tsc -p .`, `npm run lint`, `npm run build` and `npm test` from `client/`. No `.at()`. Check color contrast.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask for it.
- They hit usage limits. Background agents can die then, so record what was left.

## Verification status

At the time of writing (2026-12-09 late evening, HEAD `c8b4155` plus the uncommitted work above):
- `npm run lint`: passes.
- `npx tsc -p .` and `npm run build`: **fail** only in `src/features/admin/content/components/SearchBox.test.tsx`. It imports `./SearchBox`, which the student-search session moved to `components/ui/`. That session's test run should move the test.
- `npm test` (test-runner's full run): 1554 passed, 1 failed (TestPages "names each Results button…", the space bug in open item 5), and SearchBox.test.tsx couldn't load (as above). The natural-sort files pass: 326/326.


---

<!-- Archived by /refresh on 2026-12-10 14:12 -->

# Session Recap

_Last updated: 2026-12-10_

Stable facts and domain rules are in [project-overview.md](project-overview.md), including list search and sort, Admin Users, profiles, mock APIs and the test policy. Older recaps are in [history.md](history.md). Test items are in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes the profile feature, which is committed; treat it as history.

## Where things stand

The frontend is almost done, with only Phase 4 cleanup left before the backend. HEAD is `c8b4155`. **Uncommitted:**
- student and admin list search and sort in the URL (this session);
- natural name sorting (a parallel session);
- a11y space fixes;
- updated tests (about 1,690 pass).

The user has the commit message (below) and is about to commit. Wiring Study, Test and the Dashboard to `contentApi` is **deferred to the backend** (user).

**To-do before the backend** (user's list, in this order; start here):
1. **DONE (uncommitted):** Search/sort follow-ups from the test-runner (test-todos.md, section 2026-12-10). Each needs the user's OK before fixing:
   - **SearchBox loses a search that's cleared while the previous one is still loading** (`components/ui/SearchBox.tsx:49`). In a data router, the URL keeps the old `?q=` until the loader finishes. The cleared box then equals the old `query`, so nothing is sent, and the box follows the URL back to "sql". This is the **1 failing test** (ContentPages › "searches what the box holds last, even when it's cleared…"). Runner's fix: skip only when the text equals both `query` and the last search sent, and set `sent.current = query` when the box follows `query`.
   - **Page buttons still work while a new search or sort loads.** Page 2 is fetched with the old sort, then replaced by the new page 1. Suggested fix: disable `Pagination` while `searching`, in `SubjectsTable` / `SetsList`.
   - **Sidebar set links read "Closures4 questions"** (`study/components/SubjectSidebar.tsx:126-129`). The title and count spans run together. Add a space or an sr-only separator.
   - *(Done in this refresh: project-overview.md now describes the URL search and the student lists. Tick that test-todos item next time test-todos is updated.)*
2. **DONE (uncommitted; both pages are built, the second as "Access Denied"). Placeholders:**
   - Both catch-all 404 routes (`router/PublicRoutes.tsx` and `router/AdminRoutes.tsx`, `path: "*"`) render `<div>404: page not found</div>`. Point them at the `RouteError` / `notFound` design.
   - **/unauthorized** (`PublicRoutes.tsx`) renders `<div>unauthorized</div>`. Admins land there from student-only pages, so build a real page.
3. **DONE (uncommitted):** Rename the set `title` field to `name` (user decided). Do it before the backend, because the schema will copy the types.
   - `FlashcardSet` / `SetSummary` / `SetInput` `.title`;
   - admin `SetSort` key `"title"` → `"name"` (the student `SET_LIST_SORTS` already uses `name`);
   - `setTitle` → `setName` in the admin dashboard, `mockAdminData`, authApi's `StudentTest` and `StudentTestHistory`;
   - `searchSets` in `study/listQuery.ts` reads `s.title`.
   - About 35 source and 17 test files. Plan it in slices.
   - **Done** (all three slices: content types, admin sort key, `setName` and the dashboards' `name`).
4. **Browser pass (the user does this themselves; don't list it as Claude's to-do):** nothing from 12-09 or 12-10 has been opened in a browser: Users, profiles, the admin dashboard, the Study/Test lists, TestSetup, and the new toolbars beside the headings on narrow screens.
5. **DONE (uncommitted):** `UsersToolbar` should reuse `ListToolbar` (it duplicates the search box and sort select). The Students | Admins toggle and `listParams.ts` stay. Propose it first.
6. **The user decides:**
   - account status controls (suspend), which the roadmap lists but nobody asked for;
   - ~~Resources search~~: not needed (user, 2026-12-10).
- **Left for the backend:** the `contentApi` wiring; the global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` vs `mockStudentActivity`).
- `docs/devnotes/roadmap.md` has no boxes ticked, even for built work, so don't use it as a status list.

## Code architecture (as built this session)

- **Shared toolbar** (moved from `features/admin/content/components/`):
  - `components/ui/SearchBox.tsx`:
    - `SEARCH_DELAY_MS` = 300; `useEffectEvent` calls the latest `onSearch`.
    - Optional `query` prop: the box starts with it and follows outside changes (the render-time `seenQuery` pattern, like `UsersToolbar`). Without `query`, it keeps its own text and skips repeats via the `sent` ref.
  - `components/ui/ListToolbar.tsx`: SearchBox plus a "Sort by" select. Props: `searchLabel`, `query?`, `onSearch`, `sortOptions`, `sort`, `direction`, `onSort`.
  - `components/ui/sortOptions.ts`: `SortOption<Sort>`, `sortValue(sort, dir)` → "sets:desc". `admin/content/sortOptions.ts` keeps only `SUBJECT_SORTS` / `SET_SORTS`.
- **`hooks/useListQuery.ts`**:
  - `parseListQuery(params, options)` → `ListOptions` (from `content/types.ts`). `q` is trimmed. A missing sort means options[0]'s field. A missing or invalid `dir` means that sort's first direction in the menu. An unknown sort means options[0].
  - `toListSearchParams` leaves out defaults: Name A–Z → "", Z–A → `dir=desc`, Fewest sets → `sort=sets&dir=asc`.
  - `useListQuery(options)` → `[list, update]`. `update(partial)` merges and calls `setSearchParams(…, { replace: true })`.
- **Student lists**:
  - `features/study/listQuery.ts`:
    - `SUBJECT_LIST_SORTS` (name/sets) and `SET_LIST_SORTS` (name/questions).
    - `searchSubjects` / `searchSets` use a private `searchAndSort`: contains-match, case-insensitive; then `localeCompare` with base sensitivity and `numeric`, count ties A–Z. It duplicates contentApi's private `sortRows` (about 10 lines).
  - `study/components/ListSection.tsx`:
    - A section labelled by an h2, with the count `<p aria-live="polite">` under it (`showCount=false` makes it sr-only), and the toolbar on the right (`items-end`).
    - Shows the children, or "No {noun}s match “q”." / "There are no {noun}s yet.".
  - Used by `SubjectList` ("Subjects", count visible), `Study.tsx` and `TestPicker.tsx` ("Sets", `showCount={false}`).
- **Admin lists**:
  - `admin/content/loaders.ts`: `subjectsLoader` and `subjectLoader` parse the URL and return `options`. Admin sets still use `sort=title`.
  - `usePagedList(initial, fetchPage(page))`: `update`, `options` and `shownOptions` were removed (back to its pre-search form).
  - `SubjectsPage`: the toolbar, plus a new `SubjectsTable` keyed by `location.search`. `SubjectPage`: the toolbar at page level, and `SetsList` keyed by `${subject.id}${location.search}`.
  - `searching` (navigation loading on the same pathname) dims the table, like `UsersPage`.
- **A11y fixes**:
  - `TestHistory` reads "Results from {date}".
  - `SubjectSidebar` reads "{n} questions".
  - `NewCardPage` has an aria-hidden "Card 4/30" plus an sr-only "Card 4 of 30".
  - `SubjectCard` is named "Browse {name} sets".
  - `TestResults`' `ReviewGroup` lost its `empty` prop; empty groups aren't rendered (user's edit).

## Decisions and their reasons

- **Students get the same search and Sort menu as admin, on all four lists, starting Name A–Z** (user picked these defaults). Set sizes say "questions", as the student pages do.
- **Search and sort live in the URL with replace**, for student and admin lists alike (user, reversing the 12-09 "page state" choice for admin). The reason: Back from an item should return to the same list.
- **Set lists show a "Sets" heading but no "N sets" count** (user: the subject header already shows it). The user tried removing the heading too, then restored it. The count stays sr-only, so search results are still announced.
- **Admin uses Users' pattern (loader + keyed table)** rather than having usePagedList resync. This keeps the pages consistent; tests must look the panel up again after a search.
- **The student sets' URL key is `name`**, which matches the label and the planned rename.
- **All the sentence-case label changes in `c8b4155` were intentional** (user): "View profile", "Start studying", "Link Invalid", "Edit subject", "Reveal answer", "Begin", "Results", "Retake test"…
- **Tests only on request** (user, 2026-12-10). This is now in CLAUDE.md, project-overview and memory.

## Open items

1. **Untested since the last test run** (add here whatever gets built without tests):
   - **Reverse a test** (user approved; do it in the next test run): `SearchBox.test.tsx` › "sends nothing for text equal to the query, even after sending other text the query hasn't caught up with". It pins the old bug and **fails until reversed**: going back to "react" while "sql" loads should send "react".
   - `SearchBox`: text typed while a search loads stays when that search lands, then is searched.
   - Page buttons are off while a search or sort loads (`Pagination` `disabled`, `ListPanel` `searching`): Subjects, Sets, Students, Admins.
   - `SubjectSidebar`: pin the set link's name "Closures 4 questions" exactly.
   - `hooks/useUrlOptions.ts` (new): a sort picked while a search loads keeps the search, and the reverse (Users and the other lists).
   - `UsersToolbar` on `ListToolbar`.
   - `components/ui/ErrorPage`, `router/NotFoundPage` (both catch-all routes) and `router/UnauthorizedPage` (admin, student and guest wording and links).
2. **Tests that fail only in full runs** (timing): ContentPages "admin nav › opens the Subjects page", ContentPages "lets a full set take cards again after one is deleted", AdminDashboard "opens from /admin", some TestPages and StudySessionPage tests. Each passes alone. Ask before fixing.
3. **test-todos.md still open:**
   - invalid `?dir=` (it now means "missing", consistent with useListQuery; suggest ticking);
   - old dashboard failures (ask);
   - two "Pending" content-search items (done; tick);
   - natural-sort edge cases (user: keep as is; tick);
   - "Unknown subject/set" fallback (leave);
   - the 2026-12-10 items in To-do 1.
4. **Carried over:**
   - `searchAndSort` duplicates `contentApi`'s `sortRows` (sharing it would mean exporting a helper from contentApi);
   - the 3 s timer is duplicated in `useNotice` / `FadingStatus`;
   - a `location.state` notice shows again on Back;
   - the calendar's lightest green;
   - `SubjectTile` extras;
   - `ProfileSection`'s own `joinedFormat`;
   - Delete Account mentions test history for admins;
   - the admin button labels "Add card" / "Edit subject" (user: leave for later);
   - don't arm artifact watches without saying so.

## Working with this user

- Claude writes the code; the user approves decisions (memory: review piece by piece).
  - **For a feature:** ask with defaults (AskUserQuestion), propose numbered slices, build one per "continue", and give a reading order after each.
  - Small clear requests can be built directly, flagging each choice Claude made.
  - When they reverse something, say so in one line and just do it.
- **Tests only when they ask** (memory: tests only on request). Otherwise run `npx tsc -p .`, `npm run lint` and the most affected existing tests, and add untested work to Open item 1. When they do ask: the test-writer, then the test-runner with the writer's report. `SendMessage` the running agent about code changes. Fix code issues only with approval, and never edit their tests. The agents can't delete or move files, so Claude does `git rm` / `git mv` for them.
- They edit files mid-session and run **parallel sessions**. Re-read before editing, keep their changes, point out problems in their edits (e.g. leftover `{ }` around JSX), and don't touch another session's files.
- They answer terse questions quickly. Give a recommendation rather than a survey, and explain causes plainly.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()`. Check color contrast. They hit usage limits; record what was left when agents die.

## Verification status

At the time of writing (2026-12-10, HEAD `c8b4155` plus uncommitted work):
- `npx tsc -p .`, `npm run lint` and `npm run build`: **all pass**.
- `npm test` (test-runner's full run): **1692 passed, 1 failed**. The failure is the SearchBox clear-while-loading bug (To-do 1). The admin-nav timing flake shows up sometimes.


---

<!-- Archived by /refresh on 2026-12-10 15:43 -->

# Session Recap

_Last updated: 2026-12-10 (second refresh of the day)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Test items are in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes the committed profile feature; treat it as history.

## Where things stand

**The frontend cleanup before the backend is finished.** HEAD is `c219ea1`; everything is committed except this refresh's context files. The user's whole pre-backend to-do list is done or dropped:
- **Done and committed:** search/sort fixes, `UsersToolbar` on `ListToolbar`, set `title` → `name`, the 404 and Access Denied pages.
- **Dropped (user):** Resources search, and account suspension.
- **Not Claude's job:** browser checks (the user does them).

**Since then (2026-12-10, uncommitted):** role-aware links on the error pages (`router/useHomeLink.ts`), footer icon hover (the user will add the real URLs later), tab titles (`router/Page.tsx`, `components/ui/PageTitle.tsx`), nav highlights on nested pages, `ScrollRestoration`, and a SearchBox fix. Role management and card search were **dropped** (user).

**Next:** the backend, starting with roadmap Phase 5 (API types, loading and error conventions), then Phase 6 (Express, PostgreSQL). `server/` is an empty folder; nothing has been planned or agreed yet. Testing per phase is in [testing-plan.md](testing-plan.md).

**Deferred to the backend (user):** wiring Study, Test and the Dashboard to `contentApi`; a global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` in `admin/dashboard/mockAdminData.ts` vs `auth/mockStudentActivity`).

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Code architecture (what changed this session)

- **`hooks/useUrlOptions.ts`** (new): `useUrlOptions(parse, write)` → `[options, change]`. `options` always come from the URL. `change((latest) => next)` builds on the last pick even while it's still loading: it stores `{ options, key }` and uses it while `location.key` is unchanged. Each change replaces the history entry. `useListQuery` and `UsersPage` use it.
  - It avoids `useNavigation` because `useListQuery.test.tsx` uses `MemoryRouter`, where that hook throws.
  - Showing the pending options at once was tried and undone: student lists then filtered before the URL changed, which broke tests.
- **`components/ui/SearchBox.tsx`:** `sent` (state) is the last search sent, or a newer `query` from outside. Text equal to `sent` isn't sent again. When `query` becomes what the box sent, that search has landed, so the text stays.
- **`components/ui/Pagination.tsx`** has `disabled`; **`ListPanel`** has `searching` (dims rows, disables page buttons). `SubjectsPage`, `SubjectPage`, `StudentsTable` and `AdminsTable` pass it. Plain paging leaves the buttons on.
- **`UsersToolbar`** is the Students | Admins toggle plus `ListToolbar`. `onChange` takes an updater. `listParams.ts` uses the shared `SortOption` from `components/ui/sortOptions.ts`.
  - Picking a sort or list within 300 ms of typing now applies that first; the search follows.
- **Set `name`:** `FlashcardSet`, `SetSummary`, `SetInput`, `SetScore` (dashboard) and `SetActivity` (admin dashboard) use `name`; `CardMisses` and `StudentTest` use `setName`. `SetSort` is `"name" | "cards"`. The duplicate-name `ContentError` is on field `name` (`checkSetName`).
- **Error pages:** `components/ui/ErrorPage.tsx` (title, message, back, `contained`) is used by `router/RouteError.tsx`, `router/NotFoundPage.tsx` (both `*` routes; `back` defaults to home) and `router/UnauthorizedPage.tsx`.
  - The `Page` suffix is needed: `NotFound.tsx` clashes with `notFound.ts` on macOS, which ignores case.

## Decisions and their reasons

- **No Resources search and no account suspension** (user). Suspension: students can't post or affect each other, and an admin can already delete one.
- **The unauthorized page is titled "Access Denied"** (user agreed; "Unauthorized" reads like an error code). Admin: "This page is for students."; student: "This page is for admins."; both link "Back to Dashboard". Guest: "You don't have access to this page.", "Back to home".
- **Wiring to `contentApi` waits for the backend** (user).

## Open items

1. **Untested since the last test run** (add here whatever gets built without tests): nothing.
2. **Split the large test files by page the next time we work on them:** `ContentPages.test.tsx` (about 4,200 lines) and `UsersPages.test.tsx` (about 2,600). Reading them whole costs a lot of tokens.
3. **test-todos.md** (only the test-runner writes there). Most unchecked items are done and need ticking: the 2026-12-10 section, the "Pending" content-search items, the stale project-overview note. Still open: old dashboard failures (ask); invalid `?dir=` (suggest ticking); natural-sort edge cases (user: keep as is); "Unknown subject/set" fallback (leave).
4. **Small carried-over items** (none urgent):
   - `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`;
   - the 3 s timer is duplicated in `useNotice` / `FadingStatus`;
   - a `location.state` notice shows again on Back;
   - the calendar's lightest green;
   - `SubjectTile` extras;
   - `ProfileSection`'s own `joinedFormat`;
   - Delete Account mentions test history for admins;
   - the admin button labels "Add card" / "Edit subject" (user: leave for later);
   - the Sort menu on URL-backed lists shows the old choice until the load finishes, though `ListToolbar`'s comment says "at once".

## Working with this user

- Claude writes the code; the user approves decisions (memory: review piece by piece).
  - **For a feature:** propose numbered slices, build one per "continue", and give a reading order after each.
  - Small clear requests can be built directly, flagging each choice Claude made.
  - When they reverse something, say so in one line and just do it.
- **Tests only when they ask** (memory: tests only on request), in the main thread by default; run only new or edited test files. See CLAUDE.md and [testing-plan.md](testing-plan.md).
- **They do browser checks themselves** (memory). Don't list a browser pass as remaining work.
- They edit files mid-session and run **parallel sessions**. Re-read before editing, keep their changes, and don't touch another session's files.
- They answer tersely. Give a recommendation rather than a survey, and explain causes plainly.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()`. Check color contrast. They hit usage limits; record what was left when agents die.
- Don't arm artifact watches without saying so.
- **Shell:** use absolute paths. The working directory moves between calls, and running `npx tsc` or `vitest` outside `client/` does the wrong thing. macOS `sed` has no `\b`.

## Verification status

Working tree on top of `c219ea1` (2026-12-10):
- `npx tsc -p .`, `npm run lint`, `npm run build`: **all pass**.
- Full `npx vitest run`: 1804 passed, 9 failed, all in `ListSection.test.tsx` (its setup had no router). Fixed and rerun alone: all pass. No intermittent failures in that run.


---

<!-- Archived by /refresh on 2026-12-10 21:28 -->

# Session Recap

_Last updated: 2026-12-10 (third refresh of the day)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes the old profile feature; treat it as history.

## Where things stand

**The frontend is finished and committed** at `fb2aa57`; only this refresh's context files are uncommitted. This session built role-aware error links, footer hover, tab titles, nested nav highlights, `ScrollRestoration` and a SearchBox fix, then tested it all along with the earlier untested work. It also changed how testing is done.

**Next: the backend, starting with roadmap Phase 5** (API request/response types, loading and error conventions), then Phase 6 (Express + TypeScript, PostgreSQL with raw SQL through `pg`, migrations, seeds). Read those phases in `docs/devnotes/roadmap.md` first. `server/` is an empty folder, and nothing has been planned or agreed yet.

**Deferred to the backend (user):** wiring Study, Test and the Dashboard to `contentApi`; a global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` in `admin/dashboard/mockAdminData.ts` vs `auth/mockStudentActivity`).

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Code architecture (what changed this session)

- **`router/useHomeLink.ts`**: the role-based way out, used by `NotFoundPage`, `UnauthorizedPage` and `RouteError`. The guest label is "Back to Home".
- **`router/Page.tsx`** + **`components/ui/PageTitle.tsx`**: tab titles, set in the route lists. Chosen over an effect on `document.title` because a layout's effect would run after the error page's and override it.
- **`components/layouts/MainContent.tsx`** holds `<ScrollRestoration />`, since all three layouts share it. It needs a data router.
- **`components/ui/SearchBox.tsx`**: new `landed` prop (the location's key, passed by `ListToolbar` through `useLocation`). Without it, a nav link clicked while a search loaded reset the list but left the old text, because `query` was "" before and after. `ListToolbar` therefore needs a router in tests.
- **`hooks/useUrlOptions.ts`**: `change((latest) => next)` builds on the last pick while it loads, and replaces the history entry without scrolling. It avoids `useNavigation`, which throws under `MemoryRouter`.
- **Test setup:** `src/test/setup.ts` sets `asyncUtilTimeout` to 5 s and stubs `window.scrollTo`; `vite.config.js` sets `testTimeout` to 30 s. Slow role queries hitting the old limits caused the failures seen only in full runs.
- **`router/AppRoutes.test.tsx`** rebuilds `AppRouter`'s tree, so update it if `AppRouter.tsx` changes structure.

## Decisions and their reasons

- **Dropped (user):** Resources search, account suspension, role management, card search. Don't propose them again.
- **Testing happens in the main thread by default**, because agents start cold and reread everything. The Sonnet `test-writer` is for large batches and the Opus `test-runner` only for independent reviews. Details in CLAUDE.md.
- **Run only new or edited test files** unless the user asks for the full suite. It's fair to suggest a full run when shared code or test setup changed.
- **Backend tests will use Vitest + Supertest** against a separate test database. The user wants to set up Postman and pgAdmin through MCP after the API routes exist; Claude advised that they're for manual checks and to skip MCP at first.

## Open items

1. **Footer links are placeholders** (`dummypage`, which opens the 404). The user will add the real URLs; external ones need `<a>` rather than `Link`.
2. **Untested since the last test run** (add here whatever gets built without tests): nothing.
3. **Split the large test files by page the next time we work on them:** `ContentPages.test.tsx` (about 4,200 lines) and `UsersPages.test.tsx` (about 2,600). Reading them whole costs a lot of tokens.
4. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), and two natural-sort edge cases (user: keep as is).
5. **`client/.vitest/json/output.json` is tracked by git**, and every test run changes it. Restore it with `git checkout`, or suggest ignoring it (not raised with the user yet).
6. **Small carried-over items** (none urgent):
   - `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`;
   - the 3 s timer is duplicated in `useNotice` / `FadingStatus`;
   - a `location.state` notice shows again on Back;
   - the calendar's lightest green;
   - `SubjectTile` extras;
   - `ProfileSection`'s own `joinedFormat`;
   - Delete Account mentions test history for admins;
   - the admin button labels "Add card" / "Edit subject" (user: leave for later);
   - the Sort menu on URL-backed lists shows the old choice until the load finishes, though `ListToolbar`'s comment says "at once".

## Working with this user

- Claude writes the code; the user approves decisions (memory: review piece by piece).
  - **For a feature:** propose numbered slices, build one per "continue", and give a reading order after each.
  - Small clear requests can be built directly, flagging each choice Claude made.
  - When they reverse something, say so in one line and just do it.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask before starting.
- **They watch time and token costs closely.** Say when something isn't worth it, and don't start agents unasked.
- **They do browser checks themselves** (memory). Don't list a browser pass as remaining work.
- They edit files mid-session and run **parallel sessions**. Re-read before editing, keep their changes, and don't touch another session's files.
- They answer tersely. Give a recommendation rather than a survey, and explain causes plainly. They're learning, and often ask how or why something works.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()`. Check color contrast. They hit usage limits; record what was left when agents die.
- Don't arm artifact watches without saying so.
- **Shell:** use absolute paths. The working directory moves between calls, and running `npx tsc` or `vitest` outside `client/` does the wrong thing. It's zsh: an unquoted variable holding several paths isn't split. macOS `sed` has no `\b`. Run Prettier only on the files you changed.

## Verification status

At `fb2aa57` (2026-12-10):
- `npx tsc -p .`, `npm run lint`, `npm run build`: **all pass**.
- Last full `npx vitest run`: 1804 passed, 9 failed, all in `ListSection.test.tsx` (its setup had no router). Fixed and rerun alone: all pass, so nothing is known to fail. No intermittent failures in that run; one clean run isn't proof.


---

<!-- Archived by /refresh on 2026-12-10 23:52 -->

# Session Recap

_Last updated: 2026-12-10 (fourth refresh of the day)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The backend's agreed design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before any backend work.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend was finished at `fb2aa57`. This session planned the backend and built its start; none of it is committed yet (the user commits).

The first five backend steps, agreed with the user:
1. API contract: **done**.
2. Express server: **done**.
3. PostgreSQL and the connection: **done**.
4. Migrations (8 tables) and seed data: **done**; both have run on the local `handbook` database.
5. First page end to end: **backend half done** (`GET /api/v1/subjects`).

**Next: the frontend half of step 5.** Connect `/study` and its sidebar to `GET /api/v1/subjects`, with loading and "Couldn't load" states. After that: Phase 7, authentication, since most other endpoints need to know who is logged in.

What the next step involves:
- `features/study/page/loaders.ts` `subjectsLoader` (shared by `/study` and `/test`) returns `SUBJECTS`; `SubjectLayout.tsx` passes `SUBJECTS` to `SubjectSidebar`.
- The mock shape is `Subject { id, sets: FlashcardSet[] with cards }` and uses `id` in URLs. The API sends `id` (a numeric string), `slug`, and sets with `cardCount` instead of `cards`. So links must use `slug`, and counts must come from `cardCount` (`countCards`, `searchSets`, `SubjectCard`, `SetCard`, `SubjectHeader`, the sidebar).
- Subject and set pages, sessions, test history and the Dashboard still read the mock. The seeded slugs equal the mock ids, so URLs work in both.
- The Vite dev server is at `localhost:5173`; CORS already allows it. A future API helper needs `credentials: "include"`, must read `body.data.data`, and must turn error bodies into something the forms can use (`message`, `field`).

## Code architecture (`server/`)

The folders are the user's: `routes/` → `controllers/` → `models/` (SQL lives here), plus `config/` and `utils/`. Claude added `migrations/`, `scripts/` and `seeds/`.

- **`server.ts`**: checks the database, listens, shuts down cleanly. **`app.ts`**: Express only (user's split). Order: helmet, morgan, cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **`config/env.ts`** loads `.env` with dotenv; everything reads `env`. New variables also go in `.env.example`. **`config/db.ts`**: the `pg` pool. **`config/rateLimit.ts`**: 500 requests / 15 min / IP.
- **`utils/AppError.ts`**: `new AppError(message, statusCode, field?)`. **`controllers/errorController.ts`**: `handleNotFound`, and `handleError`, whose `toAppError` converts known library errors. Postgres duplicates (code `23505`) and JWT errors **aren't converted yet**; add them with the first endpoint that needs them.
- **`scripts/migrate.ts`** runs new `migrations/NNN_name.sql` files, each in a transaction, and records them in `schema_migrations`. **`scripts/seed.ts`** + **`seeds/content.ts`**.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase (`AS "cardCount"`).
- The unique indexes on name and email use `lower(...)`, so look users up with `WHERE lower(email) = lower($1)`. `users_email_unique`, `subjects_name_unique` and `sets_name_unique` are the constraint names to map to form fields.

## Decisions and their reasons

Those already in api-design.md aren't repeated.

- **No `hpp`** (user): it silently does nothing on Express 5. **No `catchAsync`** (user, after first asking for it): Express 5 forwards async errors itself.
- **No Docker** (user doesn't have it). **No Postgres or Postman MCP**: `psql` and `curl` do the job. Playwright MCP may be useful later, but costs tokens.
- **The JWT holds only the user id** (user): middleware sets `req.userId`, and roles are looked up in the database.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns.
- **`created_by` only, no counters** (user): created counts cover only content that still exists. The mock still counts deleted content. Suggested to the user: the admin Dashboard's "In Total" counts every card, including ones whose creator was deleted.
- **A separate `password_resets` table** (user, after asking why).
- `test_responses` also has `UNIQUE (test_session_id, card_id)`, which Claude added.
- **`slugify` package** (user), installed in `server/`. When the POST routes for subjects and sets are built, **a middleware will turn the name into a slug with `slugify()`** (user). We still check for duplicates and the reserved slugs.
- **Dropped earlier (user):** Resources search, account suspension, role management, card search. Don't propose them again.
- **Backend tests will use Vitest + Supertest** with a separate test database.

## Open items

1. **Login and every API endpoint are built** (2026-12-10). Left from the login list: consider rate limiting by user, since a class may share one IP. Guests get 3 cards from `…/cards` but the whole set from `…/cards/study` (user).
2. **At deployment:** `NODE_ENV=production` (otherwise stack traces leak); `JWT_SECRET`; `trust proxy`; frontend and API on one site for the cookies; real email in `utils/sendEmail.ts` (it only prints in development); a way to create the first real admin, since the seed refuses to run in production.
3. **Dates in JSON are ISO text** (Claude's choice, told to the user); the frontend still uses epoch milliseconds, so convert when connecting. The API takes either for `startedAt`/`endedAt`.
4. **ESLint and the format hook don't cover `server/`.** Mentioned to the user; no answer yet.
5. **Disk space is tight** (2.8 GB free on 2026-12-10; it had fallen to 0.9 GB). Warn before large downloads.
6. **Untested (no written tests):** the whole server. Claude checked each piece by hand.
7. **The frontend's roughly 1,800 tests rely on the mocks**, so connecting pages will break some.
8. Deferred frontend work (user): wiring Study, Test and the Dashboard to the API; a global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` in `admin/dashboard/mockAdminData.ts` vs `auth/mockStudentActivity`).
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. **Split `ContentPages.test.tsx` (about 4,200 lines) and `UsersPages.test.tsx` (about 2,600)** by page next time they're worked on.
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and changes on every test run. Not raised with the user yet.
13. **Small carried-over items** (none urgent): `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`; the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on URL-backed lists shows the old choice until the load finishes.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reads it in **small slices: one per "continue"** (for example, one table per migration), with a reading order after each.
- **They're learning SQL and know MongoDB.** Explain new syntax line by line the first time it appears, with small examples and JavaScript comparisons. They ask "why" often; answer fully before moving on, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Say when something isn't worth it, and don't start agents unasked.
- **They do browser checks themselves** (memory). Don't list a browser pass as remaining work.
- They edit files mid-session and run **parallel sessions**. Re-read before editing, and don't touch another session's files.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs (`--include='*.ts'`), and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed.
- **Checking database rules:** use `BEGIN … ROLLBACK`, or a temporary database through `DATABASE_URL`, never the user's data.

## Verification status

2026-12-10, uncommitted on top of `fb2aa57`:
- `client/`: `tsc`, `lint` and `build` **pass** (nothing changed there this session; tests not run).
- `server/`: `npm run build` **passes**. The server starts, connects, and returns the 4 seeded subjects from `GET /api/v1/subjects`. All 8 migrations also ran on an empty database.


---

<!-- Archived by /refresh on 2026-12-11 13:52 -->

# Session Recap

_Last updated: 2026-12-10 (fifth refresh of the day)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before any backend work or connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend was finished at `fb2aa57`. **The backend API is finished at `7af7bf4`**: every route in api-design.md works, including login, tests, both dashboards and admin users. The frontend doesn't use it yet. Only edits to files in `.claude/contexts/` and `docs/` are uncommitted.

**Next (suggested; the user hasn't picked): connect the frontend to the API.** Start with `/study` and its sidebar using `GET /api/v1/subjects`, with loading and "Couldn't load" states, or with login, since most pages need to know who is logged in.

What connecting involves:
- A shared API helper: `credentials: "include"`, read `body.data.data` (and `body.pagination` on paged lists), and turn error bodies into something the forms can use (`message`, `field`). CORS already allows `localhost:5173`.
- `features/study/page/loaders.ts` `subjectsLoader` (shared by `/study` and `/test`) returns the mock `SUBJECTS`; `SubjectLayout.tsx` passes `SUBJECTS` to `SubjectSidebar`.
- The mock shape is `Subject { id, sets: FlashcardSet[] with cards }` with `id` in URLs. The API sends a numeric-string `id`, a `slug`, and sets with `cardCount` instead of `cards`. So links must use `slug`, and counts `cardCount` (`countCards`, `searchSets`, `SubjectCard`, `SetCard`, `SubjectHeader`, the sidebar). Seeded slugs equal the mock ids, so URLs work in both.
- Dates arrive as ISO text; the frontend uses epoch milliseconds.
- Names that differ from the frontend's: `lastGrade` per card on `…/cards/study` (the frontend does the cap to Box 3; `null` means Box 1); `expiredCount` / `questionCount` (frontend: `expired` / `total`); the admin lists use `results` + `pagination` + `data.data` (frontend: `Page { items, total, page, pageCount, pageSize }`); `?query=&sort=&direction=` (the frontend's own URLs use `q` and `dir`); `?role=admin` (frontend URL: `admins`).
- Dashboards send `testTimes` / `studyTimes`; the frontend turns those into calendars and streaks, because it knows the time zone.

## Code architecture (`server/`)

The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, **`identifyUser`**, routes, then the 404 and error handlers **last**. **`server.ts`** checks the database and listens.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`. `adminRoutes` runs `requireAdmin` first, then holds `/dashboard`, `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`. `meRoutes` runs `requireLogin`. `authRoutes` is sign up, login, logout, password reset.
- **Login:** a 7-day JWT in the httpOnly `login` cookie, holding only the user id (`utils/loginCookie.ts`). `middleware/auth.ts`: `identifyUser` runs on every request, sets `req.userId` and `req.userRole` from the database, and treats a bad or outdated cookie as a guest; `requireLogin` / `requireStudent` / `requireAdmin` give 401 or 403. Changing a password makes older cookies invalid.
- **Other middleware:** `addSlug` (name → `req.body.slug` with `slugify`); `limitCards` (sets `res.locals.cardLimit`: 3 for guests, `null` for no limit).
- **Shared helpers in `utils/`:** `getOr404`, `validate` (`validName`, `validStatus`, `isId`…), `validateAccount`, `validateSession`, `confirmPassword`, `pagination`, `listOptions`, `slug`, `password`, `sendEmail` (prints in the terminal in development), `dashboard` (the student Dashboard's rules, ported from the frontend's `scores.ts`).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts` sends the response; its `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there.
- **Migration 002** creates the `natural_sort` collation. **Migration 009** has two views: `test_scores` (one row per test, with its score) and `latest_scores` (each student's latest test on each *published* set). Averages and Dashboard numbers come from these.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map, never user input.
- TypeScript: give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

Those already in api-design.md aren't repeated.

- **Controllers are imported whole** (user): `import * as subjectController`, then `subjectController.getSubjects`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. The user changed `subjectRoutes.ts` to a default export; routers since then follow that (`healthRoutes.ts` still uses a named export).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` (browsing) but every card from `…/cards/study`** (user). It means the 3-card limit is an incentive, not protection; the user was told.
- **No ORM for now** (the user asked about Prisma; Claude recommended keeping raw SQL here and using Prisma in the next project. They didn't reply, and carried on with SQL).
- **No `hpp`** (it does nothing on Express 5) and **no `catchAsync`** (Express 5 forwards async errors) (user). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns.
- **`created_by` only, no counters** (user). Creating content now saves it. The admin Dashboard's "In Total" counts every card, including ones whose creator was deleted.
- **Claude's choices, not discussed much:** ISO dates; unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; `card_count` comes from the server; login allows 30 failed tries per 15 minutes per IP.
- **Dropped earlier (user):** Resources search, account suspension, role management, card search. Don't propose them again.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up yet).

## Open items

1. **Tests for the whole server are unwritten.** Claude checked every route by script on a temporary database (169 checks; the only miss was a wrong expectation in the script). By [testing-plan.md](testing-plan.md), the backend work of Phases 6–12 is now due: login and permissions, and saving tests, also call for an independent review. **The user hasn't been reminded yet: ask before starting.**
2. **The frontend's roughly 1,800 tests rely on the mocks**, so connecting pages will break some.
3. **At deployment:** `NODE_ENV=production` (otherwise stack traces leak); a new `JWT_SECRET`; `trust proxy`; frontend and API on one site for the cookies; real email; a way to create the first real admin (the seed refuses to run in production).
4. Consider rate limiting by user, since a class may share one IP address.
5. The seed has no test history, so Dashboards are empty until a student takes a test. Not raised with the user.
6. **ESLint and the format hook don't cover `server/`.** Mentioned to the user; no answer yet.
7. **Disk space is tight** (2.1 GB free on 2026-12-10). Warn before large downloads.
8. Deferred frontend work (user): a global loading spinner; "Couldn't load" states; one copy of the activity data (`STUDENT_ACTIVITY` in `admin/dashboard/mockAdminData.ts` vs `auth/mockStudentActivity`).
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. **Split `ContentPages.test.tsx` (about 4,200 lines) and `UsersPages.test.tsx` (about 2,600)** by page next time they're worked on.
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and changes on every test run. Not raised with the user yet.
13. **Small carried-over items** (none urgent): `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`; the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on URL-backed lists shows the old choice until the load finishes.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices (one per "continue"), but **for the backend they asked for each slice all at once, to review in bulk**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with small examples and JavaScript or Mongoose comparisons. They've seen joins, `GROUP BY`, `COUNT`, `LIMIT`/`OFFSET`, `RETURNING` and `COLLATE`. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet**; Claude offered to go through any file.
- They ask "why" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Say when something isn't worth it, and don't start agents unasked.
- **They do browser checks themselves** (memory). Don't list a browser pass as remaining work.
- **They edit files mid-session** and run parallel sessions. Re-read a file before changing it: this session Claude overwrote their edit to `subjectRoutes.ts` and had to recover it from VS Code's history.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it.
- They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>` from `server/`.
- **Checking the server:** create a temporary database, set `DATABASE_URL`, then migrate, seed and start on another `PORT`; drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:<port> -sTCP:LISTEN | xargs kill`); `kill %1` left it running. The user's own server runs on port 3000.

## Verification status

2026-12-10, at `7af7bf4` plus edits to notes:
- `client/`: `tsc`, `lint` and `build` **pass** (nothing changed there this session; tests not run).
- `server/`: `tsc` and `npm run build` **pass**. All 9 migrations have run on the local `handbook` database, which holds only the seed data.


---

<!-- Archived by /refresh on 2026-12-11 14:13 -->

# Session Recap

_Last updated: 2026-12-11_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend UI and the whole backend API were finished at `7af7bf4`. **We're now connecting the frontend to the API. Done: auth, Account Settings, Study, and Test Mode's content. ** Commit `4c4d21c` (pushed) holds only the server changes and the deleted files, because Claude had staged the deletions with `git rm` and VS Code commits only what's staged. The rest of the client work was still uncommitted when this was written.

**Test Mode's results and history are now connected too** (2026-12-11; the "For Test Mode" list below is done, except that `testHistory.ts` and `studyHistory.ts` stay, as types only, until the admin pages are connected). **The student Dashboard is connected too** (`dashboard/services/dashboardService.ts`, `types.ts`; `scores.ts` and `scores.test.ts` now only serve the mock admin students, so delete them with the admin Users mocks). **Next:** then the admin pages (content, Users, admin Dashboard). After that, the order given to the user: add real content, final testing, deploy.

For Test Mode:
- Add `features/test/services/testService.ts` for `POST`/`GET …/test-sessions`, `GET …/test-sessions/:id` and `GET …/track-record`. Replace `features/test/data/testHistory.ts`, `data/attemptsApi.ts` and the calculations in `trackRecord.ts` that the API now does. Users: `test/loaders.ts`, `TestSessionPage.tsx` (save, and the previous score), `TestHistory.tsx` (its `setId` prop is really the set's **slug**, a stopgap).
- Until then, results live in memory keyed by **slug** (`subjectId: subject.slug, setId: set.slug`), which equals the mock ids, so the mock Dashboard keeps working.
- API names: `expiredCount` / `questionCount` (frontend: `expired` / `total`); lists send `pagination` + `data.data`; dates are ISO text (frontend: epoch ms). `POST` takes `timerSeconds`, `startedAt`, `endedAt`, `responses: [{ cardId, grade, expired, clockMs }]`; the server copies the question text.
- Decide what happens when saving a test fails: unlike a study session, a lost test matters, so offer a retry.

**Guests and loaders:** loaders run before the route guards, so a guest's fails with a 401. The fix is an `errorElement` *inside* the guard (`/dashboard` in `StudentRoutes`; `/test` and `/admin` already had one), so `RequireRole` still redirects to `/login`.

For the rest:
- Dashboards send `testTimes` / `studyTimes`; the frontend turns those into calendars and streaks, because it knows the time zone.
- Admin lists use `results` + `pagination` + `data.data` (frontend: `Page { items, total, page, pageCount, pageSize }`); API `?query=&sort=&direction=` (the frontend's own URLs use `q` and `dir`); `?role=admin` (frontend URL: `admins`).

**Mocks still in use**, to delete as their pages are connected: `study/data/mockStudyData.ts` (`SUBJECTS`, types `MockSubject` / `MockSet`) and `study/data/studyHistory.ts` (Dashboard); `auth/mockUsersApi.ts` (was `authApi.ts`) and `auth/mockStudentActivity.ts` (admin Users and Dashboard); `content/contentApi.ts` (admin content); `admin/dashboard/mockAdminData.ts`. Meanwhile the admin Users page doesn't list real accounts, deleting a student there fails, and finished study sessions don't show on the Dashboard.

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; meant to be committed).
- **Each feature has its own `services/` folder** (user): `auth/services/authService.ts` + `apiUser.ts` (`toUser`), `account/services/accountService.ts`, `admin/users/services/userService.ts` (`createAdmin` so far), `study/services/studyService.ts`. Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` when the app loads (spinner meanwhile, "Couldn't Load" + Try again if it fails); a later 401 makes the user a guest. `/logout` waits for the API.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again (revalidates). Loaders turn a 404 into `notFound(...)`. `useAuthForm` shows `ApiError`s by `field`.
- **`NavigationProgress`** (in `MainContent`): a thin green bar at the top while a page loads, after 400 ms. This is the global loading indicator that was deferred.
- **Study:** `SubjectLayout` has its own loader (all subjects) and passes them down with `<Outlet context>`; `StudyHome` / `TestHome` read `useOutletContext`. Page loaders come from `contentLoaders(basePath)` in `study/page/loaders.ts` and are shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. URL params are `:subjectSlug` / `:setSlug`; sets have `cardCount`, and cards are loaded separately. A set with no cards gives a Not Found page instead of a session. `startingBoxes(cards)` uses each card's `lastGrade`.
- **Tests:** `src/test/setup.ts` makes `fetch` fail, so tests never reach the real server. **`src/test/fakeApi.ts`** stands in for the API's auth and account routes (`addAccount`, `getAccount`, `resetFakeApi`; started by `renderAuthApp`); extend it for other routes.

### Server (`server/`)
The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **Auth middleware is in `authController.ts`** (user; `middleware/auth.ts` is gone): **`protect`** checks the JWT cookie and sets `req.user` (`id`, `role`) or responds 401; **`restrictTo(...roles)`** goes after it and responds 403; `identifyUser` is `protect` that lets guests through, only on `cardRoutes`. Applied at the top of `adminRoutes`, `meRoutes` and `testSessionRoutes`, and per route in `setRoutes`.
- **Login:** a 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`). Any password change makes older cookies invalid (tested all three ways). Passwords: bcrypt, cost 12.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`; `adminRoutes` → `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`.
- **Other middleware:** `addSlug`; `limitCards` (3 cards for guests).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts`'s `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there.
- **Migration 009** has two views, `test_scores` and `latest_scores`; averages and Dashboard numbers come from these. Migration 002 has the `natural_sort` collation.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map. Give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

This session:
- **Services in each feature, not one `src/services/` layer** (user): matches the feature folders.
- **Resources stay hardcoded** (user): removed from the roadmap and the README's entities. Don't propose a Resources API.
- **The same-second JWT gap stays** (user): a token made in the same second as a password change still works. Setting `password_changed_at` back 1 second would widen it; the real fix (the date inside the JWT) isn't worth it.
- **Delete mock-dependent tests while connecting** (user): remove each page's mock data, mock API and the tests relying on them. **Exception: the auth tests are adapted, never deleted** (user, 2026-12-11): `auth/pages/AuthPages.test.tsx` and `account/page/AccountSettings.test.tsx`, recovered after Claude deleted them. For Study and Test, the agreed advice is to write new tests from scratch once every page is connected, using the old files (in git at `7af7bf4`) as a list of cases.
- **"Average Score"** (user) in the Dashboard's `SummaryTiles`.

Earlier:
- **Controllers are imported whole** (user): `import * as subjectController`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. Routers are default exports (`healthRoutes.ts` still uses a named one).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` but every card from `…/cards/study`** (user): an incentive, not protection.
- **No ORM** (raw SQL here; Claude suggested Prisma for the next project). **No `hpp`** and **no `catchAsync`** (not needed on Express 5). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns. **`created_by` only, no counters** (user).
- **Claude's choices, not discussed much:** unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; login allows 30 failed tries per 15 minutes per IP.
- **Dropped (user):** Resources search, account suspension, role management, card search.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up).

## Open items

1. **Untested.** The whole server has no automated tests; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and saving tests. The user was asked and chose to connect the frontend first. Most newly connected client code has none either (the auth pages and Account Settings do, 37 tests): the Study pages and session, Test pages, services, `RouteError`'s Try again, `NavigationProgress`, and Test Mode's results and history (`testService`, `useSaveTest`'s failed save and retry, `TestHistory`'s load errors; connected 2026-12-11, checked only by script), and the Dashboard's loader and page (`Dashboard.test.tsx` was deleted; script check only). Claude checked auth and Study by script against a real server on a temporary database.
2. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` set in the host's settings (otherwise the site calls localhost); `trust proxy`; frontend and API on one site for the cookies; real email; a way to create the first admin (the seed refuses to run in production); README instructions.
3. Consider rate limiting by user, since a class may share one IP address.
4. The seed has no test history, so Dashboards will be empty until a student takes a test. Not raised with the user.
5. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer yet.
6. **Disk space is tight** (2.1 GB free on 2026-12-10). Warn before large downloads.
7. Two copies of the mock activity data (`STUDENT_ACTIVITY` in `mockAdminData.ts` vs `mockStudentActivity.ts`): goes away once the admin pages are connected.
8. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
9. **`ContentPages.test.tsx` (about 4,300 lines) and `UsersPages.test.tsx` (about 2,600)** rely on mocks, so they go when the admin pages are connected.
10. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
11. **`client/.vitest/json/output.json` is tracked by git** and changes on every test run; Claude restores it with `git checkout -- .vitest`. Not raised with the user.
12. **Small carried-over items** (none urgent): `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`; the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on admin lists shows the old choice until the load finishes.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices, but **for the backend, and so far for connecting, they take each slice all at once**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with JavaScript or Mongoose comparisons. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet**.
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Don't start agents unasked.
- **They do browser checks themselves** (memory). Logins: `student@example.com` / `admin@example.com`, `password123`.
- **They edit files mid-session** and run parallel sessions. Re-read a file before changing it.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it. If an instruction would backfire, explain before doing it (the 1-second change).
- **Don't use `git mv`, `git rm` or `git add`**: a partly staged tree made their commit miss most of the work. They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. `/refresh` runs only when they ask.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed, not folders (some test files aren't formatted, so it makes noise). From `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`.
- **Checking against a real server:** create a temporary database, set `DATABASE_URL`, then migrate, seed and start (`npx tsx server.ts`) on another `PORT`; drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:<port> -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For client code, a temporary Vitest config (no setup file) and test, run with `VITE_API_URL` set and a `fetch` wrapper that keeps the cookie, works well; delete both afterwards.

## Verification status

2026-12-11, uncommitted on top of `7af7bf4`:
- `client/`: `tsc`, `lint` and `vite build` **pass**. The last run of the affected tests had 890, with 1 failure (the "Average Score" text), fixed since. The full suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations have run on the local `handbook` database. Migration 010 stops a retried save from creating a duplicate test: one test per student per start time (user).


---

<!-- Archived by /refresh on 2026-12-11 14:31 -->

# Session Recap

_Last updated: 2026-12-11_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend UI and the whole backend API are built, and **we're connecting the frontend to the API page by page. Done: auth, Account Settings, Study, Test Mode (including saving tests and history) and the student Dashboard**, all committed in `86a7795` except this refresh's edits to the context files.

**Next: the rest of the admin pages.** Content (subjects, sets, cards) is connected but not committed, and 6 tests in `UsersPages.test.tsx` fail because of it (they open content pages through the old mock). Then Users, then the admin Dashboard. After that, in the order given to the user: add real content, final testing, deploy.

For the admin pages:
- **No guest handling needed:** `/admin` already has `RequireRole` outside its `errorElement` (see Client below).
- Put API calls in `services/` folders in each feature (`admin/users/services/userService.ts` already has `createAdmin`). Content routes are named by slug: `/admin/subjects/:subjectSlug/sets/:setSlug/cards/:cardId`. Today's mock functions take ids.
- Lists send `results` + `pagination` + `data.data` (frontend: `Page { items, total, page, pageCount, pageSize }`, in `content/types.ts`). API: `?query=&sort=&direction=&page=` (the frontend's own URLs use `q` and `dir`); `?role=admin` (frontend URL: `admins`).
- The content forms use `ContentError { field }` from the mock API; the real one throws `ApiError { status, field }`. Loaders turn a 404 into `notFound(...)`; `or404` is exported from `study/page/loaders.ts`.
- The admin Dashboard sends `testTimes` / `studyTimes`; the browser turns those into calendars (as `dashboard/loader.ts` does), because it knows the time zone. Dates are ISO text in the API and epoch ms in the frontend; services convert.

**Mocks still in use**, to delete as their pages are connected:
- `content/contentApi.ts` (admin content). Other mocks import it too, so check before deleting.
- `auth/mockUsersApi.ts` and `auth/mockStudentActivity.ts` (admin Users and Dashboard); `admin/dashboard/mockAdminData.ts`.
- Kept only for those: `study/data/mockStudyData.ts` (`SUBJECTS`), `study/data/studyHistory.ts` and `test/data/testHistory.ts` (types only), and `dashboard/scores.ts` with `scores.test.ts` (the student Dashboard no longer uses them).

Until then, the admin Users page doesn't list real accounts, deleting a student there fails, and admin content edits don't reach Study or Test.

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body, stayOnLoggedOut })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401 unless `stayOnLoggedOut`). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; committed).
- **Each feature has its own `services/` folder** (user): `auth/` (`authService.ts`, `apiUser.ts`), `account/`, `admin/users/`, `study/`, `test/` (`testService.ts`), `dashboard/` (`dashboardService.ts`). Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` when the app loads (spinner meanwhile, "Couldn't Load" + Try again if it fails); a later 401 makes the user a guest. `/logout` waits for the API.
- **Guests and loaders:** loaders run *before* the route guards, so a guest's fails with a 401. The fix is an `errorElement` **inside** `RequireRole`, so the guard still renders and redirects to `/login`. `/dashboard` (in `StudentRoutes`), `/test` and `/admin` all have one.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again (revalidates). `useAuthForm` shows `ApiError`s by `field`.
- **`NavigationProgress`** (in `MainContent`): a thin green bar at the top while a page loads, after 400 ms.
- **Study:** `SubjectLayout` has its own loader (all subjects) and passes them down with `<Outlet context>`. Page loaders come from `contentLoaders(basePath)` in `study/page/loaders.ts`, shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. A set with no cards gives a Not Found page instead of a session.
- **Test Mode:** types in `test/types.ts`. `hooks/useSaveTest.ts` saves and retries (`status`: idle / saving / saved / failed); `TestSessionPage` warns on leaving until `saved`; `TestResults` shows the failure panel, and the score change (from the API) once saved. `TestHistory` and its results dialog show an error if they can't load (the dialog has Try again).
- **Dashboard:** types in `dashboard/types.ts`. `NEEDS_REVIEW_BELOW` there is only wording; the server's copy in `utils/dashboard.ts` decides.
- **Tests:** `src/test/setup.ts` makes `fetch` fail, so tests never reach the real server. **`src/test/fakeApi.ts`** stands in for the API's auth and account routes (started by `renderAuthApp`); extend it for other routes. `AppRoutes.test.tsx` spies on `dashboardService.getDashboard`.

### Server (`server/`)
The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **Auth middleware is in `authController.ts`** (user): **`protect`** checks the JWT cookie and sets `req.user` (`id`, `role`) or responds 401; **`restrictTo(...roles)`** goes after it and responds 403; `identifyUser` is `protect` that lets guests through, only on `cardRoutes`.
- **Login:** a 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`). Any password change makes older cookies invalid. Passwords: bcrypt, cost 12.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`; `adminRoutes` → `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`.
- **Other middleware:** `addSlug`; `limitCards` (3 cards for guests).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts`'s `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there (except `test_sessions_start_unique`, which `createTest` handles with `ON CONFLICT DO NOTHING`).
- **Migration 009** has two views, `test_scores` and `latest_scores`; averages and Dashboard numbers come from these. Migration 002 has the `natural_sort` collation. **Migration 010** allows one test per student per start time.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map. Give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

This session (all user-approved):
- **A failed test save keeps the student on the results page** with Try again, and leaving asks first: unlike a study session, a lost test matters.
- **Duplicate tests are prevented by start time:** if a save works but the reply is lost, Try again would otherwise save it twice and skew averages.

Earlier:
- **Services in each feature, not one `src/services/` layer** (user): matches the feature folders.
- **Resources stay hardcoded** (user). Don't propose a Resources API.
- **The same-second JWT gap stays** (user): a token made in the same second as a password change still works; fixing it isn't worth it.
- **Delete mock-dependent tests while connecting** (user): remove each page's mock data, mock API and the tests relying on them. **Exception: the auth tests are adapted, never deleted** (`auth/pages/AuthPages.test.tsx`, `account/page/AccountSettings.test.tsx`). For the rest, the agreed advice is to write new tests from scratch once every page is connected, using the old files (Study and Test in git at `7af7bf4`; `Dashboard.test.tsx` and `trackRecord.test.ts` at `67eb028`) as a list of cases.
- **Controllers are imported whole** (user): `import * as subjectController`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. Routers are default exports (`healthRoutes.ts` still uses a named one).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` but every card from `…/cards/study`** (user): an incentive, not protection.
- **No ORM** (raw SQL here; Claude suggested Prisma for the next project). **No `hpp`** and **no `catchAsync`** (not needed on Express 5). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns. **`created_by` only, no counters** (user).
- **Claude's choices, not discussed much:** unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; login allows 30 failed tries per 15 minutes per IP.
- **Dropped (user):** Resources search, account suspension, role management, card search.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up).

## Open items

1. **Untested.** The whole server has no automated tests; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and saving tests. The user chose to connect the frontend first. Most newly connected client code has none either: the Study pages and session, Test pages, saving and retrying tests (`useSaveTest`), `TestHistory`'s load errors, the Dashboard's loader and page, the services, `RouteError`'s Try again, `NavigationProgress`, the admin content pages (connected 2026-12-11; `ContentPages.test.tsx` deleted, old cases in git at `86a7795`) with `contentService`, `usePagedList`'s `failed`/`retry` and `useContentForm` staying busy while the next page loads. Claude checked auth, Study, Test Mode, the Dashboard and admin content by script against a real server on a temporary database.
2. **A flaky test:** `AppRoutes.test.tsx` "doesn't scroll when the admin Users list is sorted" failed once in a large run, then passed 3 out of 3 alone. It relies on the admin mocks.
3. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` set in the host's settings (otherwise the site calls localhost); `trust proxy`; frontend and API on one site for the cookies; real email; a way to create the first admin (the seed refuses to run in production); running the migrations; README instructions.
4. Consider rate limiting by user, since a class may share one IP address.
5. The seed has no test history, so a student's Dashboard starts empty (the user has been told).
6. **A test can't be saved if the student's clock is more than 5 minutes ahead** (`validateSession.ts` rejects it). Not raised with the user.
7. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer yet.
8. **Disk space is tight** (2.1 GB free on 2026-12-10). Warn before large downloads.
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. **`ContentPages.test.tsx` (about 4,300 lines) and `UsersPages.test.tsx` (about 2,600)** rely on mocks, so they go when the admin pages are connected. So does the duplicate mock activity data (`mockAdminData.ts` vs `mockStudentActivity.ts`).
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and can change on test runs; Claude restores it with `git checkout -- .vitest`. Not raised with the user.
13. **Small carried-over items** (none urgent): `searchAndSort` (`study/listQuery.ts`) duplicates `contentApi`'s `sortRows`; the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on admin lists shows the old choice until the load finishes; `vite build` warns about a large chunk.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices, but **for the backend, and so far for connecting, they take each slice all at once**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with JavaScript or Mongoose comparisons. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet** (`ON CONFLICT DO NOTHING` got one sentence).
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Don't start agents unasked.
- **They do browser checks themselves** (memory). Logins: `student@example.com` / `admin@example.com`, `password123`.
- **They edit files mid-session** and run parallel sessions. Re-read a file before changing it.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it. If an instruction would backfire, explain before doing it.
- **Don't use `git mv`, `git rm` or `git add`**: a partly staged tree once made their commit miss most of the work. They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. **Only the user can run `/refresh`**; Claude can't invoke it.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed, not folders (some test files aren't formatted). From `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`.
- **Checking against a real server:** `createdb` a temporary database (add `/Applications/Postgres.app/Contents/Versions/latest/bin` to PATH), set `DATABASE_URL` and `PORT=3999`, then migrate, seed and start (`npx tsx server.ts`); drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:3999 -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For client code, a temporary Vitest config (no setup file, `VITE_API_URL` in `test.env`) and a test that wraps `fetch` to keep the login cookie and renders real pages or `AppRouter.routes` works well; delete both afterwards.

## Verification status

2026-12-11, at `86a7795`:
- `client/`: `tsc`, `lint` and `npm run build` **pass**. The last run of affected tests: 520 of 521 passed (the flaky one is open item 2). The full suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations have run on the local `handbook` database.


---

<!-- Archived by /refresh on 2026-12-11 15:59 -->

# Session Recap

_Last updated: 2026-12-11_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend UI and the whole backend API are built, and **every page is now connected to the API**. The admin Users pages and admin Dashboard were the last (2026-12-11, uncommitted on top of `b88f1c4`); all mocks are deleted. Resources stays hardcoded.

**Next: email through Resend** (agreed 2026-12-11: after connecting, before final testing and deployment): put Resend inside `server/utils/sendEmail.ts` for password resets, and send a welcome email from `signUp`. Real users need a domain verified in Resend. After that: real content, final testing, deploy.

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body, stayOnLoggedOut })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401 unless `stayOnLoggedOut`). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; committed).
- **Each feature has its own `services/` folder** (user): `auth/` (`authService.ts`, `apiUser.ts`), `account/`, `admin/users/` (`userService.ts`), `admin/dashboard/` (`adminDashboardService.ts`), `admin/content/` (`contentService.ts`; its request helpers, shared with the other admin services, are in `admin/services/adminRequests.ts`), `study/`, `test/` (`testService.ts`), `dashboard/` (`dashboardService.ts`). Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` when the app loads (spinner meanwhile, "Couldn't Load" + Try again if it fails); a later 401 makes the user a guest. `/logout` waits for the API.
- **Guests and loaders:** loaders run *before* the route guards, so a guest's fails with a 401. The fix is an `errorElement` **inside** `RequireRole`, so the guard still renders and redirects to `/login`. `/dashboard` (in `StudentRoutes`), `/test` and `/admin` all have one.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again (revalidates). `useAuthForm` shows `ApiError`s by `field`.
- **`NavigationProgress`** (in `MainContent`): a thin green bar at the top while a page loads, after 400 ms.
- **Study:** `SubjectLayout` has its own loader (all subjects) and passes them down with `<Outlet context>`. Page loaders come from `contentLoaders(basePath)` in `study/page/loaders.ts`, shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. A set with no cards gives a Not Found page instead of a session.
- **Test Mode:** types in `test/types.ts`. `hooks/useSaveTest.ts` saves and retries (`status`: idle / saving / saved / failed); `TestSessionPage` warns on leaving until `saved`; `TestResults` shows the failure panel, and the score change (from the API) once saved. `TestHistory` and its results dialog show an error if they can't load (the dialog has Try again).
- **Admin content:** slugs, not ids, go into every request; `loaders.ts` fetches the subject, then the set, then the card, so a 404 can say which is missing. `useContentForm` awaits `onSaved` (which returns `navigate`'s promise), so a form stays busy until the next page loads: otherwise a second click could save twice, or save to a URL a rename just changed. `usePagedList` returns `failed` and `retry`; `ListPanel` shows them as "Couldn't load the list." + Try again. `useContentForm` and `DeleteAction` read `ApiError`.
- **Dashboard:** types in `dashboard/types.ts`. `NEEDS_REVIEW_BELOW` there is only wording; the server's copy in `utils/dashboard.ts` decides.
- **Tests:** `src/test/setup.ts` makes `fetch` fail, so tests never reach the real server. **`src/test/fakeApi.ts`** stands in for the API's auth and account routes (started by `renderAuthApp`); extend it for other routes. `AppRoutes.test.tsx` spies on `dashboardService.getDashboard` and on `contentService`, `userService` and `adminDashboardService` (`fakeContent()`, `fakeUsers()`).

### Server (`server/`)
The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **Auth middleware is in `authController.ts`** (user): **`protect`** checks the JWT cookie and sets `req.user` (`id`, `role`) or responds 401; **`restrictTo(...roles)`** goes after it and responds 403; `identifyUser` is `protect` that lets guests through, only on `cardRoutes`.
- **Login:** a 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`). Any password change makes older cookies invalid. Passwords: bcrypt, cost 12.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`; `adminRoutes` → `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`.
- **Other middleware:** `addSlug`; `limitCards` (3 cards for guests).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts`'s `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there (except `test_sessions_start_unique`, which `createTest` handles with `ON CONFLICT DO NOTHING`).
- **Migration 009** has two views, `test_scores` and `latest_scores`; averages and Dashboard numbers come from these. Migration 002 has the `natural_sort` collation. **Migration 010** allows one test per student per start time.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map. Give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

Earlier on 2026-12-11 (all user-approved):
- **A failed test save keeps the student on the results page** with Try again, and leaving asks first: unlike a study session, a lost test matters.
- **Duplicate tests are prevented by start time:** if a save works but the reply is lost, Try again would otherwise save it twice and skew averages.

Older:
- **Services in each feature, not one `src/services/` layer** (user): matches the feature folders.
- **Resources stay hardcoded** (user). Don't propose a Resources API.
- **The same-second JWT gap stays** (user): a token made in the same second as a password change still works; fixing it isn't worth it.
- **Delete mock-dependent tests while connecting** (user): remove each page's mock data, mock API and the tests relying on them. **Exception: the auth tests are adapted, never deleted** (`auth/pages/AuthPages.test.tsx`, `account/page/AccountSettings.test.tsx`). For the rest, the agreed advice is to write new tests from scratch once every page is connected, using the old files (Study and Test in git at `7af7bf4`; `ContentPages.test.tsx` at `86a7795`; `Dashboard.test.tsx` and `trackRecord.test.ts` at `67eb028`) as a list of cases.
- **Controllers are imported whole** (user): `import * as subjectController`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. Routers are default exports (`healthRoutes.ts` still uses a named one).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` but every card from `…/cards/study`** (user): an incentive, not protection.
- **No ORM** (raw SQL here; Claude suggested Prisma for the next project). **No `hpp`** and **no `catchAsync`** (not needed on Express 5). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns. **`created_by` only, no counters** (user).
- **Claude's choices, not discussed much:** unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; login allows 30 failed tries per 15 minutes per IP.
- **Dropped (user):** Resources search, account suspension, role management, card search.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up).

## Open items

1. **Untested.** The whole server has no automated tests; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and saving tests. The user chose to connect the frontend first. Most newly connected client code has none either: the Study pages and session, Test pages, saving and retrying tests (`useSaveTest`), `TestHistory`'s load errors, the Dashboard's loader and page, the services, `RouteError`'s Try again, `NavigationProgress`, the admin content pages (connected 2026-12-11; `ContentPages.test.tsx` deleted, old cases in git at `86a7795`) with `contentService`, `usePagedList`'s `failed`/`retry` and `useContentForm` staying busy while the next page loads; the admin Users pages (lists, profile, editing, setting a password, deleting) with `userService` and their loaders, and the admin Dashboard's page, loader and service (connected 2026-12-11; old cases for both in git at `b88f1c4`). Claude checked every connected page by script against a real server on a temporary database.
2. _(Resolved: `UsersPages.test.tsx` deleted; the flaky Users sort test no longer uses mocks.)_
3. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` set in the host's settings (otherwise the site calls localhost); `trust proxy`; frontend and API on one site for the cookies; real email (`resend` is installed in `server/` but nothing imports it; the user added it and hasn't said more); a way to create the first admin (the seed refuses to run in production); running the migrations; README instructions.
4. Consider rate limiting by user, since a class may share one IP address.
5. The seed has no test history, so a student's Dashboard starts empty (the user has been told).
6. **A test can't be saved if the student's clock is more than 5 minutes ahead** (`validateSession.ts` rejects it). Not raised with the user.
7. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer yet.
8. **Disk space is tight** (2.1 GB free on 2026-12-10). Warn before large downloads.
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. _(Resolved: the mock activity data is deleted.)_
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and can change on test runs; Claude restores it with `git checkout -- .vitest`. Not raised with the user.
13. **Small carried-over items** (none urgent): the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on admin lists shows the old choice until the load finishes; `vite build` warns about a large chunk.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices, but **for the backend, and so far for connecting, they take each slice all at once**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with JavaScript or Mongoose comparisons. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet** (`ON CONFLICT DO NOTHING` got one sentence).
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Don't start agents unasked.
- **They do browser checks themselves** (memory). Logins: `student@example.com` / `admin@example.com`, `password123`.
- **They edit files mid-session**, run parallel sessions, and may commit between messages (and trim the commit message), so check `git log` before saying what's uncommitted. Re-read a file before changing it.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it. If an instruction would backfire, explain before doing it.
- **Don't use `git mv`, `git rm` or `git add`**: a partly staged tree once made their commit miss most of the work. They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. **Only the user can run `/refresh`**; Claude can't invoke it.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed, not folders (some test files aren't formatted). From `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`.
- **Checking against a real server:** `createdb` a temporary database (add `/Applications/Postgres.app/Contents/Versions/latest/bin` to PATH), set `DATABASE_URL` and `PORT=3999`, then migrate, seed and start (`npx tsx server.ts`); drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:3999 -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For client code, a temporary Vitest config (no setup file, `VITE_API_URL` in `test.env`) and a test that wraps `fetch` to keep the login cookie and renders real pages or `AppRouter.routes` works well; delete both afterwards.

## Verification status

2026-12-11, with Users and the admin Dashboard connected:
- `client/`: `tsc`, `lint` and `npm run build` **pass**, and so do the affected tests (`src/router`, `admin`, `dashboard`, `study`: 731 of 731). The full suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations have run on the local `handbook` database.
- Users and the admin Dashboard were checked by script the same way as admin content. Admin content was checked by script against a real server on a temporary database (since dropped): create, edit, delete, duplicate names, renames, the 30-card limit, search, sort, missing pages, lost connection.


---

<!-- Archived by /refresh on 2026-12-11 17:44 -->

# Session Recap

_Last updated: 2026-12-11_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md): read it before connecting a page.** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

The frontend UI and the whole backend API are built, **every page is connected to the API** (no mocks left; Resources stays hardcoded), and **development email works** through Mailtrap. All committed as of `31d8841` (2026-12-11).

**Next, in the agreed order: real content, final testing, deploy.** Nothing specific was chosen for the next session, so ask. Final testing means the testing plan's backend phases (open item 1) plus new client tests; read [testing-plan.md](testing-plan.md) and ask before starting. Resend for production email comes with deployment (open item 3).

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body, stayOnLoggedOut })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401 unless `stayOnLoggedOut`). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; committed).
- **Each feature has its own `services/` folder** (user): `auth/` (`authService.ts`, `apiUser.ts`), `account/`, `admin/users/` (`userService.ts`), `admin/dashboard/` (`adminDashboardService.ts`), `admin/content/` (`contentService.ts`; its request helpers, shared with the other admin services, are in `admin/services/adminRequests.ts`), `study/`, `test/` (`testService.ts`), `dashboard/` (`dashboardService.ts`). Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` when the app loads (spinner meanwhile, "Couldn't Load" + Try again if it fails); a later 401 makes the user a guest. `/logout` waits for the API.
- **Guests and loaders:** loaders run *before* the route guards, so a guest's fails with a 401. The fix is an `errorElement` **inside** `RequireRole`, so the guard still renders and redirects to `/login`. `/dashboard` (in `StudentRoutes`), `/test` and `/admin` all have one.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again (revalidates). `useAuthForm` shows `ApiError`s by `field`.
- **`NavigationProgress`** (in `MainContent`): a thin green bar at the top while a page loads, after 400 ms.
- **Study:** `SubjectLayout` has its own loader (all subjects) and passes them down with `<Outlet context>`. Page loaders come from `contentLoaders(basePath)` in `study/page/loaders.ts`, shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. A set with no cards gives a Not Found page instead of a session.
- **Test Mode:** types in `test/types.ts`. `hooks/useSaveTest.ts` saves and retries (`status`: idle / saving / saved / failed); `TestSessionPage` warns on leaving until `saved`; `TestResults` shows the failure panel, and the score change (from the API) once saved. `TestHistory` and its results dialog show an error if they can't load (the dialog has Try again).
- **Admin content:** slugs, not ids, go into every request; `loaders.ts` fetches the subject, then the set, then the card, so a 404 can say which is missing. `useContentForm` awaits `onSaved` (which returns `navigate`'s promise), so a form stays busy until the next page loads: otherwise a second click could save twice, or save to a URL a rename just changed. `usePagedList` returns `failed` and `retry`; `ListPanel` shows them as "Couldn't load the list." + Try again. `useContentForm` and `DeleteAction` read `ApiError`.
- **Dashboard:** types in `dashboard/types.ts`. `NEEDS_REVIEW_BELOW` there is only wording; the server's copy in `utils/dashboard.ts` decides.
- **After login/signup:** `GuestOnly` (`router/guards.tsx`) does every redirect: back to `state.from` if `canReturnTo` allows it, else a student on `/signup` goes to `AFTER_SIGNUP_PATH` (`/study`, in `auth/homePath.ts`), else `homePathFor(role)` (`/dashboard` or `/admin/dashboard`). Pages never navigate themselves after `login()`, which would start a competing navigation.
- **Admin Users and Dashboard:** types in `admin/users/types.ts` (`StudentProfileData` = summary + stats, from one `GET /admin/users/:id`) and `admin/dashboard/types.ts` (with `TOP_ROWS`, `ACTIVE_DAYS`, `MIN_STUDENTS_FOR_STRUGGLING`: wording only, the server's copies decide). `userLoader` fetches the user, then (students only) page 1 of their tests; both `or404`. The admin Dashboard's calendars use `toActivity` from `dashboard/loader.ts`. `DeleteStudentSection` awaits `navigateWithNotice`, so it stays busy until the Users page loads.
- **Tests:** `src/test/setup.ts` makes `fetch` fail, so tests never reach the real server. **`src/test/fakeApi.ts`** stands in for the API's auth and account routes (started by `renderAuthApp`); extend it for other routes. `AppRoutes.test.tsx` spies on `dashboardService.getDashboard` and on `contentService`, `userService` and `adminDashboardService` (`fakeContent()`, `fakeUsers()`).

### Server (`server/`)
The folders are the user's: `routes/` → `controllers/` → `models/` (all SQL lives here), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides password reset tokens), cors, rate limit on `/api`, JSON, cookie-parser, routes, then the 404 and error handlers **last**.
- **Auth middleware is in `authController.ts`** (user): **`protect`** checks the JWT cookie and sets `req.user` (`id`, `role`) or responds 401; **`restrictTo(...roles)`** goes after it and responds 403; `identifyUser` is `protect` that lets guests through, only on `cardRoutes`.
- **Login:** a 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`). Any password change makes older cookies invalid. Passwords: bcrypt, cost 12.
- **Routers:** `subjectRoutes` → `setRoutes` → `cardRoutes` / `testSessionRoutes`, nested with `mergeParams`; `adminRoutes` → `adminSubjectRoutes` → `adminSetRoutes` → `adminCardRoutes`, and `adminUserRoutes`.
- **Other middleware:** `addSlug`; `limitCards` (3 cards for guests).
- **Errors:** `new AppError(message, statusCode, field?)`. `errorController.ts`'s `DUPLICATES` maps Postgres constraint names to a 409 message and form field, so add new unique rules there (except `test_sessions_start_unique`, which `createTest` handles with `ON CONFLICT DO NOTHING`).
- **Migration 009** has two views, `test_scores` and `latest_scores`; averages and Dashboard numbers come from these. Migration 002 has the `natural_sort` collation. **Migration 010** allows one test per student per start time.
- **Email:** `utils/sendEmail.ts` sends an `Email { to, subject, text, html }` with a nodemailer transporter to **Mailtrap's test inbox** (`env.mailtrap`, from the four `MAILTRAP_EMAIL_*` variables; listed in `.env.example`). Without them, development prints emails in the terminal; **production sends nothing yet** (logs an error). Templates in `utils/emails.ts`: `welcomeEmail` and `passwordResetEmail` (text + HTML, tables and inline styles, dark `#0f0f0f` background, white card, `{SWE}` in the logo's `#20b621` JetBrains Mono + "Handbook" in Space Grotesk via a Google Fonts `<link>` that Gmail/Outlook ignore, green button, a fallback link under each button; names go through `escapeHtml`). The sender `no-reply@swehandbook.dev` is a placeholder. `authController`'s `sendInBackground` sends without awaiting and only logs failures, so a reset request responds the same, equally fast, whether or not the account exists, and a failed email can't break signup. `getLogin` returns `name` for the greeting; the reset email's "30 minutes" is `passwordResetModel.MINUTES_VALID`.
- `BIGINT` ids arrive as strings. Use `COUNT(...)::int`, and quoted aliases for camelCase. `ORDER BY` choices come from a fixed map. Give URL params as a `type`, not an `interface`, or Express rejects a route that also has middleware.

## Decisions and their reasons

2026-12-11, this session:
- **Mailtrap (nodemailer) in development now, Resend in production later** (user). Resend's SDK can't send to Mailtrap's SMTP inbox; the user chose two senders over Resend-only with `delivered@resend.dev`. The user wants templates checked in the Mailtrap sandbox, never sent to real addresses.
- **New students go to /study after signing up** (user): their Dashboard is empty. Logging in still goes to the role's dashboard.
- **Signing up logs the user in straight away** (intentional, `signUp` calls `logIn`). Claude explained email verification as the alternative and recommended keeping it as is; the user didn't ask for verification.
- **Email copy edited by the user:** Check Your Email says "If there is an account registered to …"; titles are Title Case ("Check Your Email", "Reset Your Password"). The email address uses `break-words`, not `break-all`.

Earlier on 2026-12-11 (all user-approved):
- **A failed test save keeps the student on the results page** with Try again, and leaving asks first: unlike a study session, a lost test matters.
- **Duplicate tests are prevented by start time:** if a save works but the reply is lost, Try again would otherwise save it twice and skew averages.

Older:
- **Services in each feature, not one `src/services/` layer** (user): matches the feature folders.
- **Resources stay hardcoded** (user). Don't propose a Resources API.
- **The same-second JWT gap stays** (user): a token made in the same second as a password change still works; fixing it isn't worth it.
- **Delete mock-dependent tests while connecting** (user): remove each page's mock data, mock API and the tests relying on them. **Exception: the auth tests are adapted, never deleted** (`auth/pages/AuthPages.test.tsx`, `account/page/AccountSettings.test.tsx`). For the rest, the agreed advice is to write new tests from scratch now that every page is connected, using the old files as a list of cases: Study and Test in git at `7af7bf4`; `ContentPages.test.tsx` at `86a7795`; `Dashboard.test.tsx` and `trackRecord.test.ts` at `67eb028`; `UsersPages.test.tsx`, the Users `loaders.test.ts` and `AdminDashboard.test.tsx` at `b88f1c4`.
- **Controllers are imported whole** (user): `import * as subjectController`. **Model functions have CRUD names** (user): `getX`, `createX`, `updateX`, `deleteX`; `countX` stays. Routers are default exports (`healthRoutes.ts` still uses a named one).
- **Finding nothing isn't an error for a list** (user): 200 with an empty array.
- **Guests get 3 cards from `…/cards` but every card from `…/cards/study`** (user): an incentive, not protection.
- **No ORM** (raw SQL here; Claude suggested Prisma for the next project). **No `hpp`** and **no `catchAsync`** (not needed on Express 5). **No Docker**; **no Postgres or Postman MCP**.
- **Password hashes sit in a column called `password`** (user), so queries always list their columns. **`created_by` only, no counters** (user).
- **Claude's choices, not discussed much:** unpublished sets leave a student's scores; a card deleted during a test is left out when it's saved; login allows 30 failed tries per 15 minutes per IP.
- **Dropped (user):** Resources search, account suspension, role management, card search.
- **Backend tests will use Vitest + Supertest** with a separate test database (not set up).

## Open items

1. **Untested.** The whole server has no automated tests; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and saving tests. The user chose to connect the frontend first. Most newly connected client code has none either: the Study pages and session, Test pages, saving and retrying tests (`useSaveTest`), `TestHistory`'s load errors, the Dashboard's loader and page, the services, `RouteError`'s Try again, `NavigationProgress`, the admin content pages (connected 2026-12-11; `ContentPages.test.tsx` deleted, old cases in git at `86a7795`) with `contentService`, `usePagedList`'s `failed`/`retry` and `useContentForm` staying busy while the next page loads; the admin Users pages (lists, profile, editing, setting a password, deleting) with `userService` and their loaders, and the admin Dashboard's page, loader and service (old cases at `b88f1c4`); and email (`emails.ts`, `sendEmail.ts`, `sendInBackground`; the user checked both emails in Mailtrap); the graceful shutdown in `server.ts` and `scripts/createAdmin.ts` (2026-12-11; both checked by script only); the Brevo branch of `sendEmail.ts`. Claude checked every connected page by script against a real server on a temporary database.
2. **The server's `.env` is the user's:** Claude prints variable names only (`grep -oE '^[A-Z_]+='`), never values. A stray line there once leaked a value into output.
3. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` set in the host's settings (otherwise the site calls localhost); `trust proxy`; frontend and API on one site for the cookies; production email is **built** (user, 2026-12-11: Resend uninstalled, Gmail considered and dropped): nodemailer sends through **Brevo**'s SMTP (`smtp-relay.brevo.com:587`, `requireTLS`; constants in `sendEmail.ts`) from `EMAIL_FROM` (`SWE Handbook <no-reply@swehandbook.diapr.org>`, a subdomain of the user's other domain diapr.org, DNS on Namecheap, records checked live); `BREVO_SMTP_LOGIN`/`BREVO_SMTP_KEY` and `EMAIL_FROM` are required in production (`env.ts`); the login was verified, no real email sent yet; set all three in the host's settings; create the first admin with `npm run create-admin` (added 2026-12-11; in production, `node dist/scripts/createAdmin.js`, since tsx is a dev dependency); running the migrations; README instructions.
4. Consider rate limiting by user, since a class may share one IP address.
5. The seed has no test history, so a student's Dashboard starts empty (the user has been told).
6. **A test can't be saved if the student's clock is more than 5 minutes ahead** (`validateSession.ts` rejects it). Not raised with the user.
7. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer yet.
8. **Disk space is tight** (1.4 GB free on 2026-12-11). Warn before large downloads.
9. **Footer links are placeholders** (`dummypage`). The user will add the URLs; external ones need `<a>`.
10. **Email verification** was explained, not requested (see Decisions); don't raise it again unless asked.
11. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep as is).
12. **`client/.vitest/json/output.json` is tracked by git** and can change on test runs; Claude restores it with `git checkout -- .vitest`. Not raised with the user.
13. **Small carried-over items** (none urgent): the 3 s timer is duplicated in `useNotice` / `FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; the admin button labels "Add card" / "Edit subject" (user: later); the Sort menu on admin lists shows the old choice until the load finishes; `vite build` warns about a large chunk.

The roadmap has no boxes ticked, even for built work, so don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. They usually read in small slices, but **for the backend, and so far for connecting, they take each slice all at once**. Give a reading order after each.
- **They're learning SQL and know MongoDB/Mongoose.** Explain new syntax line by line the first time, with JavaScript or Mongoose comparisons. Views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER` and transactions are in the code but **not explained yet** (`ON CONFLICT DO NOTHING` got one sentence).
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked a question.
- **Tests only when they ask** (memory). At the end of each roadmap phase, check testing-plan.md and ask first.
- **They watch time and token costs.** Don't start agents unasked.
- **They do browser checks themselves** (memory). Logins: `student@example.com` / `admin@example.com`, `password123`.
- **They edit files mid-session**, run parallel sessions, and may commit between messages (and trim the commit message), so check `git log` before saying what's uncommitted. Re-read a file before changing it.
- They answer tersely. Give a recommendation rather than a survey. When they reverse something, say so in one line and do it. If an instruction would backfire, explain before doing it.
- **Don't use `git mv`, `git rm` or `git add`**: a partly staged tree once made their commit miss most of the work. They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked. **Only the user can run `/refresh`**; Claude can't invoke it.
- No `.at()` in `client/`. Check color contrast. They hit usage limits.
- **Shell:** use absolute paths, since the working directory moves between calls. It's zsh: quote globs, and unquoted variables aren't split. macOS `sed` has no `\b`. Run Prettier only on files you changed, not folders (some test files aren't formatted). From `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`.
- **Checking against a real server:** `createdb` a temporary database (add `/Applications/Postgres.app/Contents/Versions/latest/bin` to PATH), set `DATABASE_URL` and `PORT=3999`, then migrate, seed and start (`npx tsx server.ts`); drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:3999 -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For client code, a temporary Vitest config (no setup file, `VITE_API_URL` in `test.env`) and a test that wraps `fetch` to keep the login cookie and renders real pages or `AppRouter.routes` works well; delete both afterwards.

## Verification status

2026-12-11, at `31d8841`:
- `client/`: `tsc`, `lint` and `npm run build` **pass**. Affected tests pass (`src/router`, `admin`, `dashboard`, `study`: 731; `auth`, `account`, `router` after the signup change: 126). The full suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations have run on the local `handbook` database.
- Users and the admin Dashboard were checked by script against a real server on a temporary database (since dropped). The emails were checked by the user in Mailtrap, not by Claude.


---

<!-- Archived by /refresh on 2026-12-11 18:57 -->

# Session Recap

_Last updated: 2026-12-11 (evening)_

Stable facts and domain rules are in [project-overview.md](project-overview.md). **The API's design (routes, JSend format, status codes, tables) is in [api-design.md](../../docs/devnotes/api-design.md).** Older recaps are in [history.md](history.md). Testing per phase is in [testing-plan.md](testing-plan.md); test items in [test-todos.md](test-todos.md). [current-feature.md](current-feature.md) describes an old feature; treat it as history.

## Where things stand

Every page uses the real API. This session moved the database to **Neon**, set up **production email through Brevo**, added `npm run create-admin`, and made the server **shut down cleanly**. All committed as `f777bec`. The only uncommitted file is the user's new `.claude/.gitignore` (it ignores `teach/progress.md`; leave it to them).

**Agreed next steps, in order:** (1) **free disk space**: about 250 MB free; Claude offered `npm cache clean --force` (~6 GB in `~/.npm`), not yet answered; (2) set up **backend tests**: Vitest + Supertest on a **separate local test database** (e.g. `handbook_test`), never Neon; (3) run the testing plan's backend phases: read [testing-plan.md](testing-plan.md) and agree the phases and the independent-review parts with the user **before starting**; (4) the user adds **real content to Neon** through the admin pages; (5) deploy.

The user said "populating the neon database with mock data to run tests"; Claude explained that tests must use a local test database, and the user didn't object. Confirm if it comes up again.

## Code architecture

### Client: talking to the API
- **`src/services/apiClient.ts`** is the only file that calls `fetch`: `request<T>(path, { method, body, stayOnLoggedOut })`, `ApiError { status, field }` (status 0 = server unreachable), `ApiResponse<T>` (`{ data: { data: T } }`), `onLoggedOut(handler)` (runs on any 401 unless `stayOnLoggedOut`). URL from `VITE_API_URL` in **`client/.env`** (localhost; not a secret; committed).
- **Each feature has its own `services/` folder** (user): `auth/`, `account/`, `admin/users/`, `admin/dashboard/`, `admin/content/` (shared helpers in `admin/services/adminRequests.ts`), `study/`, `test/`, `dashboard/`. Components call `import * as xService`, never `fetch`.
- **`AuthProvider`** asks `GET /me` on load (spinner; "Couldn't Load" + Try again on failure); a later 401 makes the user a guest.
- **Guests and loaders:** loaders run before route guards, so an `errorElement` sits **inside** `RequireRole` (on `/dashboard`, `/test`, `/admin`), letting the guard redirect to `/login`.
- **Errors:** `RouteError` shows an `ApiError` as "Couldn't Load" with Try again. `useAuthForm` shows `ApiError`s by `field`. **`NavigationProgress`**: green bar after 400 ms of loading.
- **Study:** `SubjectLayout` loads all subjects and passes them via `<Outlet context>`. `contentLoaders(basePath)` in `study/page/loaders.ts` is shared with Test. `shouldRevalidate` skips refetching when only `?q=&sort=&dir=` changed. A set with no cards gives Not Found.
- **Test Mode:** `hooks/useSaveTest.ts` saves and retries (idle / saving / saved / failed); `TestSessionPage` warns on leaving until saved; `TestResults` shows the failure panel.
- **Admin content:** slugs, not ids, in every request; `loaders.ts` fetches subject, then set, then card, so a 404 says which is missing. `useContentForm` awaits `onSaved` (navigate's promise) so a form stays busy until the next page loads; `usePagedList` returns `failed`/`retry`, shown by `ListPanel`.
- **After login/signup:** `GuestOnly` (`router/guards.tsx`) does every redirect: `state.from` if `canReturnTo` allows, else a new student on `/signup` goes to `AFTER_SIGNUP_PATH` (`/study`), else `homePathFor(role)`. Pages never navigate after `login()`.
- **Admin Users and Dashboard:** types in `admin/users/types.ts` and `admin/dashboard/types.ts` (their constants are wording only; the server's copies decide). `DeleteStudentSection` awaits `navigateWithNotice`.
- **Tests:** `src/test/setup.ts` makes `fetch` fail. **`src/test/fakeApi.ts`** fakes the auth and account routes (`renderAuthApp`). `AppRoutes.test.tsx` spies on the services (`fakeContent()`, `fakeUsers()`).

### Server (`server/`)
Folders are the user's: `routes/` → `controllers/` → `models/` (all SQL), plus `config/`, `utils/`, `middleware/`. Claude added `migrations/`, `scripts/`, `seeds/`, `types/`.

- **`app.ts`** order: helmet, morgan (hides reset tokens), cors, `/api` rate limit, JSON, cookie-parser, routes, 404 and error handlers last.
- **`server.ts`** checks the database, listens, and on SIGINT/SIGTERM shuts down: `server.close()`, a **3 s grace** (`GRACE_MS`, under `tsx watch`'s 5 s force-kill) after which `server.closeAllConnections()`, then `pool.end()` and exit 0; a **second Ctrl+C exits at once** (code 1). Checked by script with a stuck request under `tsx` and `tsx watch`; the second Ctrl+C wasn't tested.
- **Auth middleware in `authController.ts`** (user): `protect` (sets `req.user`, else 401), `restrictTo(...roles)` (403), `identifyUser` (guests allowed, only on `cardRoutes`). 7-day JWT in the httpOnly `login` cookie (`utils/loginCookie.ts`); a password change invalidates older cookies; bcrypt cost 12.
- **Errors:** `new AppError(message, statusCode, field?)`; `errorController.ts`'s `DUPLICATES` maps unique constraints to 409 + field (except `test_sessions_start_unique`, handled by `ON CONFLICT DO NOTHING`).
- **Migrations:** 002 has the `natural_sort` ICU collation, 009 the `test_scores`/`latest_scores` views, 010 one test per student per start time. `scripts/migrate.ts` records runs in `schema_migrations`.
- **`config/env.ts`** reads every variable: `isProduction`, `port`, `clientOrigin`, `databaseUrl`, `jwtSecret`, `mailtrap` (four `MAILTRAP_EMAIL_*`, optional), **`brevo`** (`BREVO_SMTP_LOGIN` + `BREVO_SMTP_KEY`; **throws in production if missing**), **`emailFrom`** (`EMAIL_FROM`; required in production; dev default `SWE Handbook <no-reply@example.com>`).
- **Email (`utils/sendEmail.ts`):** `makeTransporter()` picks **Brevo in production** (`smtp-relay.brevo.com:587`, `requireTLS: true`; host and port are constants, not env) and **Mailtrap in development** (never in production; Brevo never in development even though `.env` has its keys). Without a transporter (dev, no Mailtrap) the email is printed in the terminal. Templates in `utils/emails.ts` (`welcomeEmail`, `passwordResetEmail`; text + inline-styled HTML; in both, the fallback link sits on its own line below its sentence). `authController`'s `sendInBackground` sends without awaiting and only logs failures.
- **`scripts/createAdmin.ts`** (`npm run create-admin`): needs a TTY; prints the target database's name and host (no password); asks name, email (re-asks if taken, via `userModel.getLogin`), and a hidden password twice (raw-mode `askHidden`); reuses `validUserName`/`validEmail`/`validNewPassword` and `hashPassword`; Ctrl+C exits cleanly at any prompt. Works in production, unlike the seed; there, run `node dist/scripts/createAdmin.js`, since `tsx` is a dev dependency.
- `BIGINT` ids arrive as strings; use `COUNT(...)::int` and quoted camelCase aliases; `ORDER BY` from fixed maps; URL params as a `type`, not an `interface`.

## Decisions and their reasons

2026-12-11, this session (all the user's choice unless noted):
- **Neon holds the real content; tests never touch it.** The local `handbook` database keeps the seed data for trying the app; tests get their own local database. The Neon project was created with **"Just Postgres"** (no Better Auth, storage, functions, AI Gateway or realtime: the app has its own auth and no uploads).
- **Neon has no seed data.** The seed's known-password accounts and example content don't belong there; the first admin came from `create-admin` (the user created theirs).
- **Production email: Brevo via nodemailer, not Resend and not Gmail.** Resend was **uninstalled** (it needs a domain, and the user won't buy one). A dedicated Gmail account was considered and **rejected** (the user didn't want to create one). Brevo's free tier allows ~300 emails a day over SMTP.
- **Sender domain: `swehandbook.diapr.org`**, a subdomain of **diapr.org**, the user's other project's domain (DNS on **Namecheap BasicDNS**). Four records were added (brevo-code TXT, DMARC TXT, two DKIM CNAMEs); Claude confirmed them live with `dig`. The user asked whether a subdomain looks odd to employers; Claude said no (the sender name shows first, and subdomains are common in portfolios).
- **Development email stays in Mailtrap** (earlier decision, reaffirmed): the user signed up in dev, got no real email, and that's intended.
- **Earlier:** a failed test save keeps the student on the results page; duplicate tests are prevented by start time; new students go to `/study` after signup; signup logs in straight away (email verification explained, not wanted; don't raise it again); services per feature; Resources hardcoded (don't propose a Resources API); the same-second JWT gap stays; mock-dependent tests were deleted while connecting, **except the auth tests, which are adapted** (`AuthPages.test.tsx`, `AccountSettings.test.tsx`). Old cases for rewriting tests: Study/Test at `7af7bf4`, `ContentPages.test.tsx` at `86a7795`, `Dashboard.test.tsx` and `trackRecord.test.ts` at `67eb028`, `UsersPages.test.tsx`, Users `loaders.test.ts` and `AdminDashboard.test.tsx` at `b88f1c4`.
- **Older:** controllers imported whole; CRUD model names (`countX` stays); routers are default exports; empty lists are 200; guests get 3 cards from `…/cards` but all from `…/cards/study`; no ORM, `hpp`, `catchAsync`, Docker, or Postgres/Postman MCP; hashes in a `password` column, so queries list their columns; `created_by` only, no counters; dropped: Resources search, account suspension, role management, card search.
- **pgAdmin abandoned:** the user's Mac can't run a pgAdmin new enough for Postgres 19 (error `'ServerManager' object has no attribute 'user_info'`). Suggested instead: the Microsoft "PostgreSQL" VS Code extension (or "Database Client"), TablePlus, `psql`, or Neon's web Tables page.

## Open items

1. **Untested.** No server tests at all; the testing plan's backend phases (6–12) are due, with an independent review for login/permissions and test saving. Client code without tests: Study pages and session, Test pages, `useSaveTest`, `TestHistory` errors, the Dashboard loader and page, the services, `RouteError`, `NavigationProgress`, the admin content pages with `contentService`, `usePagedList`'s `failed`/`retry`, `useContentForm`'s busy state, the admin Users pages and loaders, the admin Dashboard; email (`emails.ts`, `sendEmail.ts`, `sendInBackground`); and **this session's** `server.ts` shutdown, `scripts/createAdmin.ts` and the Brevo branch of `sendEmail.ts` (all checked by script only).
2. **Disk space is critical:** ~250 MB free on a 113 GB drive. `~/.npm` is 6.2 GB, `~/Library/Caches` 4.7 GB. Claude offered to run `npm cache clean --force`; no answer yet. Needed before installing Supertest.
3. **The server's `.env` is the user's:** print variable names only (`grep -oE '^[A-Z_]+='`), never values. It now has `DATABASE_URL` (Neon), a `# Local: DATABASE_URL=` comment (local), `BREVO_SMTP_LOGIN`, `BREVO_SMTP_KEY` and `EMAIL_FROM`; the user removed `RESEND_API_KEY`.
4. **`pg` prints a "SECURITY WARNING"** about `sslmode=require` on every start. Claude suggested changing it to `sslmode=verify-full` in the Neon string; the user hasn't answered.
5. **Production email was tested once:** a welcome email sent through a production-mode server on port 3999 reached the user's Gmail (user: "looks good"; inbox or spam not stated). The test accounts were deleted, so Neon has only the user's admin. Links in emails use `CLIENT_ORIGIN` (localhost until deployment).
6. **At deployment:** `NODE_ENV=production`; a new `JWT_SECRET`; `VITE_API_URL` in the host's settings; `trust proxy`; frontend and API on one site for the cookies; `BREVO_SMTP_LOGIN`, `BREVO_SMTP_KEY`, `EMAIL_FROM`, `CLIENT_ORIGIN` and `DATABASE_URL` in the host's settings; README instructions. The site could live on `swehandbook.diapr.org`. **Vercel runs Express as serverless functions** (the `listen` and shutdown code wouldn't run; it needs a different setup); Render or Railway run `server.ts` as is. Not decided.
7. Consider rate limiting by user (a class may share one IP address).
8. The seed has no test history, so a seeded student's Dashboard starts empty.
9. **A test can't be saved if the student's clock is more than 5 minutes ahead** (`validateSession.ts`). Mentioned once to the user; no answer.
10. **ESLint and the format hook don't cover `server/`.** Mentioned; no answer.
11. **Footer links are placeholders** (`dummypage`); the user will add the URLs; external ones need `<a>`.
12. **test-todos.md**, still unchecked: invalid `?dir=` (suggest ticking), the "Unknown subject/set" fallback (leave), two natural-sort edge cases (keep).
13. **`client/.vitest/json/output.json` is tracked by git** and can change on test runs; restore it with `git checkout -- .vitest`.
14. **Small carried-over items:** the 3 s timer is duplicated in `useNotice`/`FadingStatus`; a `location.state` notice shows again on Back; the calendar's lightest green; `SubjectTile` extras; `ProfileSection`'s own `joinedFormat`; Delete Account mentions test history for admins; admin button labels "Add card"/"Edit subject" (user: later); the admin Sort menu shows the old choice until the load finishes; the `vite build` chunk-size warning.

The roadmap has no boxes ticked, even for built work; don't use it as a status list.

## Working with this user

- Claude writes the code; the user approves decisions and reviews it. For the backend and connecting, they take each slice whole; give a reading order after each.
- **Learning SQL, knows MongoDB/Mongoose.** Explain new SQL line by line the first time, with JS/Mongoose comparisons. Not explained yet: views, `WITH`, `LAG`, `DISTINCT ON`, `FILTER`, transactions.
- They ask "why" and "what is this" often; answer fully, and don't start building when they only asked. For setup questions (pgAdmin, Neon, DNS, Brevo), give click-by-click steps.
- **Tests only when they ask** (memory). **Don't start agents unasked**; they watch token costs and hit usage limits.
- **They do browser checks themselves** (memory). Local logins: `student@example.com` / `admin@example.com`, `password123` (local `handbook` database only).
- They edit files mid-session, run parallel sessions and commit between messages; check `git log` before saying what's uncommitted. Re-read a file before changing it.
- They answer tersely; give a recommendation, not a survey. When they reverse something (this session: Resend → Gmail → Brevo), say so in one line and do it.
- **Don't use `git mv`, `git rm` or `git add`.** They commit themselves: one past-tense paragraph, no subject line, covering the whole working tree. Claude writes it when asked and points out new files to include. **Only the user can run `/refresh`.**
- No `.at()` in `client/`. Check color contrast.
- **Personal data:** the user explicitly asked for one test signup with their Gmail address; don't reuse it in other external requests without asking.
- **Shell:** absolute paths; zsh (quote globs); macOS `sed` has no `\b`. Run Prettier only on changed files; from `server/`: `../client/node_modules/.bin/prettier --config ../client/.prettierrc.json --write <files>`. Filter `pg`'s SSL warning out of command output.
- **Checking against a real server:** **`server/.env` points at Neon, so always override `DATABASE_URL`** with a temporary local database (`createdb`; PATH `/Applications/Postgres.app/Contents/Versions/latest/bin`), `PORT=3999`, migrate, seed, `npx tsx server.ts`; drop it afterwards. Never test on the user's data. Stop the server by port (`lsof -nP -tiTCP:3999 -sTCP:LISTEN | xargs kill`). The user's own server runs on port 3000. For TTY scripts, `script -q /dev/null <cmd>` with timed `printf` input works. For client code, a temporary Vitest config (no setup file, `VITE_API_URL` in `test.env`) with a test that wraps `fetch` to keep the login cookie works well; delete both afterwards.

## Verification status

2026-12-11, at `f777bec`:
- `client/`: `tsc`, `lint` and `npm run build` **pass** (the build keeps its chunk-size warning). The full test suite hasn't been run since Study was connected.
- `server/`: `tsc` **passes**. All 10 migrations ran on Neon (and earlier on the local `handbook` database).
- Brevo's login was verified with `transporter.verify()`, and one real welcome email reached the user's Gmail.


---

<!-- Archived by /refresh on 2026-12-12 00:50 -->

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
