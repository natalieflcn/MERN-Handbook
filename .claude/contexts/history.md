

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

- **Study Mode draw rules (settled this session, recorded in project-overview):** the box sets *how soon* a card returns, not *whether*: every unmastered card returns until its 3-answer cap. Next card = weighted random draw (Box 1 ×3, Box 2 ×2, Box 3 ×1), skipping the card just answered unless it's the only one left. **Never describe boxes as "75% / 50% / 25% chance"** (that was wrong; the weights are relative draw rates). **Rejected:** a per-card "points/budget/lives" system and making grades consume extra tries. The user wants one simple rule users don't have to think about, and to keep the 3-try cap.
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

- **Study Mode draw rules (settled this session, recorded in project-overview):** the box sets *how soon* a card returns, not *whether*: every unmastered card returns until its 3-answer cap. Next card = weighted random draw (Box 1 ×3, Box 2 ×2, Box 3 ×1), skipping the card just answered unless it's the only one left. **Never describe boxes as "75% / 50% / 25% chance"** (that was wrong; the weights are relative draw rates). **Rejected:** a per-card "points/budget/lives" system and making grades consume extra tries. The user wants one simple rule users don't have to think about, and to keep the 3-try cap.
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
