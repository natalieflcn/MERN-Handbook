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
- Learning project: they want to understand everything and to be able to explain it (e.g. in interviews / a LinkedIn post Claude drafted this session). Writing some backend SQL themselves was suggested.
- Estimates given: rest of walkthrough ~2–3 h of Study plus remaining Home/Resources; project in this mode ~5–7 weeks at 3–4 h/day.
- They edit files constantly, including mid-task (copy, sizes, comments). Re-read before editing; treat their changes as intended.
- They iterate visually with mockups (`docs/mockups/revisions/`); implement them, and say plainly when part of a mockup has a problem (e.g. "soon" wording).
- When asked "what do you think / you decide", give a recommendation with reasons and implement it.
- When an instruction is ambiguous, pick the most consistent reading, do it, and state the interpretation so they can correct it.
- Verify every change with `npx tsc -p .`, `npm run lint`, `npm run build`, `npm test` (from `client/`); say plainly that nothing was checked in a browser. Run Prettier on files Claude rewrites.
- They commit themselves; don't commit unless asked.

## Verification status

At the time of writing (2026-12-06, uncommitted changes on top of `e329b21`): `npx tsc -p .` passes, `npm run lint` passes, `npm run build` passes, `npm test`: 471 passed, 8 failed (the stale-wording Study tests above).
