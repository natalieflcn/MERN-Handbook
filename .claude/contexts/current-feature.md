# Current feature: admin user profile pages (Phase 4)

## STATUS at end of session (2026-12-09, evening): all slices BUILT, uncommitted

- **Built:**
  - Slices 2–3, then the user's revisions:
    - The admin profile follows `docs/mockups/revisions/admin/admin-admin-profile.png`: no line under the title; Name/Email/Joined in the Profile panel.
    - The student profile has no line under the title. Its join date is at the bottom of the Profile panel.
    - Student stats are flat with vertical dividers (`ProfileStats variant="flat"`).
    - Profile and Password sit side by side from `lg`.
    - **Password = the admin sets it directly** (`setStudentPassword`).
  - Then 3 fixes the user approved:
    1. `validateName` / `validateConfirmPassword` take `whose: "own" | "other"`. Student forms say "Enter a name." / "Confirm the password."
    2. `useAuthForm` has `reset()`. Both delete dialogs call it `onClose`.
    3. The `lg:` breakpoint on the side-by-side grid.
- **Tests:**
  - The first test-writer run covered everything up to the direct-set password (full suite passed, 1528).
  - The **second test-writer run, for fixes 1–2, was cut off by the usage limit** partway through. It may have left partly edited tests.
  - Known failing: 2 tests in `admin/users/pages/UsersPages.test.tsx` that expect the old "your" wording.
- **Next session:**
  1. Run the `test-writer` again with the fixes 1–2 brief (validation "other" wording + unit tests; dialog reset on Cancel/Esc/backdrop for DeleteStudent and DeleteAccount; useAuthForm `reset()`).
  2. Then run the new `test-runner` (CLAUDE.md now has two steps).
  3. Then the user commits.
- **test-todos.md items from the first run:** "your" wording, the Delete dialog keeping its password, panels on phones: all three are now fixed in code; tick them. "Unknown subject/set" fallback not tested: leave open.
- **Also this session (uncommitted):**
  - /study and /test now list subjects (`StudyHome`, `TestHome`, `SubjectList`, `SubjectCard`, `SubjectHeader`) with nothing active in the sidebar. The sidebar's "SUBJECTS · N" links to the list.
  - The test rules moved from TestSetup to TestHome.
  - The TestSetup timer panel keeps its own height and sits at the bottom of its column.
  - The Study/Test tests for this all passed.
  - The user has since edited `SubjectCard` (the button says "Browse") and `TestSetup.tsx`. Check whether the Study/Test tests still match.

_Written 2026-12-09, mid-feature, before a context clear. Read this before touching `features/admin/users/` or `features/auth/authApi.ts`._

The route `/admin/users/:userId` exists, but `features/admin/users/pages/UserProfilePage.tsx` is still a placeholder (name, role, email, join date, "Back to Users"). This feature replaces it with real profiles for admins and students. **Slice 1 (data) is done and uncommitted. Slices 2–3 (the pages) are next.**

## What the user asked for

- **Admin profiles:** name and email are **read-only**. The profile shows how many **subjects, sets and cards** the admin has created.
- **Student profiles:** admins can **see and edit** name and email, **reset the password** and **delete** the student. Underneath that, stats about the account's history: **last active, tests taken, questions answered, questions mastered, test history**.

## Decisions (the user chose each, 2026-12-09)

- **Where student data comes from: a generated history per student.** `features/auth/mockStudentActivity.ts` makes real `TestSessionRecord`s and `StudySessionRecord`s on the real mock sets for each seeded student. Stats come out of the student Dashboard's own `getSubjectScores` / `getOverview` (`features/dashboard/scores.ts`), so the Users list, the profile and the admin dashboard agree. Rejected: hard-coded stats per student.
- **Password: the admin sets it directly** (changed by the user later on 2026-12-09). New password + Confirm new password → `setStudentPassword(id, password)` → "Password changed." No current password needed. This **replaces** the first decision ("Send password reset link" with a confirm dialog); the user chose replace over keeping both. `sendStudentPasswordReset` stays in authApi, unused.
- **Delete student = a dialog confirmed with the admin's OWN password**, like Delete Account (`features/account/components/DeleteAccountSection.tsx`, a native `<dialog>` with `showModal`). It names the student and what's lost (account, test history, scores, study activity). Afterwards, go to `/admin/users` with the notice "Deleted {name}." (use `useNavigateWithNotice` / `useNotice` from `features/admin/content/useNotice.ts`). Rejected: a plain confirm with no password.
- **Student layout: stats first, account last.**
  ```
  ← Back to Users
  Maya Chen
  Student · maya.chen@example.com · Joined December 7, 2026
  [Last active] [Tests taken] [Questions answered] [Questions mastered]
  Test History            (date, set, subject, score; paginated, 10 a page)
  Profile          name [____] email [____]  (Save)
  Password         (Send reset link)
  Delete student   (Delete …)
  ```
  Rejected: account sections first.
- **Questions mastered** means what it does on the student Dashboard: cards whose latest test grade is 4. Most seeded students have 0; only those averaging above ~80% have any. That's accepted.
- Note: the admin-dashboard session recorded "Cards, not subjects/sets, measure admin output". That's about the **dashboard**. The user explicitly asked for subjects, sets **and** cards on the **profile**, so the counts exist for that.

## Slice 1: data (DONE, uncommitted)

- **`features/auth/mockStudentActivity.ts`** (new):
  - `ActivitySeed` holds `joinedDaysAgo`, `tests`, `studySessions`, `lastActiveDaysAgo` (null = never) and `targetScore`.
  - `generateActivity(userId, seed, offset, now)` spreads the tests between last active and joining, cycling through the 7 seed sets. Grades are spread to land near `targetScore`, and older rounds on a set score 0.3 of a level lower. Study sessions start a day after the newest test.
  - `getStudentStats(activity)` returns `{ lastActiveAt, testsTaken, questionsAnswered, questionsMastered, average }`.
- **`features/auth/authApi.ts`** ("Admin Users list", "One student, for their profile" and "Seeded accounts" sections):
  - Seeds:
    - `SEED_STUDENTS` rows are `[name, joinedDaysAgo, targetScore|null, tests, studySessions, lastActiveDaysAgo|null]`. The activity numbers are copied from the admin dashboard's `STUDENT_ACTIVITY` (`features/admin/dashboard/mockAdminData.ts`), so they match.
    - `SEED_ADMINS` rows are `[name, joinedDaysAgo, subjects, sets, cards]`: Nina Ortiz 3/9/64, Marcus Reid 1/5/41, Elena Petrova 1/4/27, Kofi Asante 0/2/12, Ruth Abernathy 0/1/5, Daniel Park 0/0/0.
    - `seedMockUsers()` fills `mockActivity` and `mockCreated`. `resetMockAccounts()` clears both.
  - **`StudentSummary.averageScore`** now comes from `getStudentStats(activity).average`, no longer a fixed number. Results are within about 4 points of the old seeded scores (e.g. Jordan 72, Hana 49 instead of 47, Tomás 40 instead of 36). Signups have no activity, so null.
  - **`AdminSummary`** now has `subjectsCreated`, `setsCreated` and `cardsCreated`: the seeded numbers plus `contentApi.createdBy(id)`.
  - New calls. All read calls have **no `delay()`** (decided this session: delays on reads made `/admin/dashboard` take ~1.6 s and broke Back navigation). Changes keep `delay()`.
    - `getStudentStatsFor(id)`: `StudentStats`.
    - `listStudentTests(id, page)`: `Page<StudentTest>`, where `StudentTest` is `{ id, subjectId, setId, endedAt, questionCount, score }`. Newest first, 10 a page. Subject and set **names aren't included**: look them up from `SUBJECTS` (`features/study/data/mockStudyData.ts`), or add them to `StudentTest`.
    - `updateStudent(id, name, email)`: reuses `updateProfile`, so a duplicate email throws `AuthError(…, "email")`.
    - `sendStudentPasswordReset(id)`.
    - `deleteStudent(adminId, adminPassword, id)`: a wrong password throws `AuthError("That password is incorrect.", "password")`. Then it deletes the account and its activity.
    - All of these work on **students only** (`studentAccount()`). Anything else throws `AuthError("This student no longer exists.")`.
  - `getUser(id)` (already existed) returns a `StudentSummary` or `AdminSummary`. `userLoader` in `features/admin/users/loaders.ts` uses it and 404s otherwise.
- **`features/content/contentApi.ts`**:
  - Has `CreatedCounts`, a private `created` map, `createdBy(userId)`, `cardsCreatedBy(userId)` and a private `countCreated()`.
  - `createSubject(input, createdByUser?)`, `createSet(subjectId, input, createdByUser?)` and `createCard(…, createdByUser?)` each add 1 to the count.
  - `resetMockContent()` clears the counts.
- **`NewSubjectPage` / `NewSetPage` / `NewCardPage`** pass `useAuth().user?.id` as the creator.
- **Seeded emails strip accents** (`tomas.silva@`, `chloe.dubois@`). The user chose this.

## Slice 2: admin profile page (NEXT)

Ask nothing more unless something is unclear. The user already approved the plan.
- In `UserProfilePage.tsx`, branch on `user.role`. Probably two components under `features/admin/users/components/`, e.g. `AdminProfile.tsx` and `StudentProfile.tsx`.
- **Admin:**
  - Header: `AdminPageHeader` with the name as title, "Back to Users", and "Admin · email · Joined date".
  - Name and email shown **read-only**: no form; a `<dl>` like the join date in `features/account/components/ProfileSection.tsx`.
  - Three count tiles: Subjects created, Sets created, Cards created. Reuse the look of the student Dashboard / admin dashboard tiles (`features/dashboard/components/SummaryTiles.tsx`, `features/admin/dashboard/components/AdminSummaryTiles.tsx`) where sensible.
  - No edit, reset or delete for admins.

## Slice 3: student profile page

- **Header:** as above, with "Student".
- **Stat tiles:**
  - Last active: a relative or absolute date. "Never" when null.
  - Tests taken.
  - Questions answered.
  - Questions mastered.
  - The profile loader should also fetch `getStudentStatsFor` and page 1 of `listStudentTests`, either in `userLoader` (only for students) or in a separate loader.
- **Test History:** a `ListPanel` with `ContentTable` (`features/admin/content/components/`) and `usePagedList` (`listStudentTests`). This gives the spinner and pagination automatically.
  - Columns: Taken (date and time; see `features/test/formatTakenAt.ts`), Set, Subject, Score (19px bold `scoreTone(score).text`, as in the Users table).
  - Set and Subject could link to the admin content pages (`paths.set` / `paths.subject` from `features/admin/content/paths.ts`, which need slugs. The `contentApi` seed slugs equal the ids).
  - Empty text: "No tests yet." (user's empty-state style: "There are no … yet.").
  - `ContentTable` always adds an empty Actions column. Either accept it or give `ContentTable` an option to leave it out.
- **Manage sections:** use `SettingsSection` (`features/account/components/SettingsSection.tsx`) and the auth form pieces (`useAuthForm`, `FormField`, `FormAlert`, `FormStatus` in `features/auth/`). The auth/account forms use `useAuthForm`, not React Hook Form (user's decision).
  - **Profile:** name and email form → `updateStudent`. On success show "Saved." and refresh the header (`useRevalidator`).
  - **Password:** a "Send password reset link" button with a confirm step → `sendStudentPasswordReset`. Status: "Reset link sent to {email}."
  - **Delete student:** `tone="danger"` section → a dialog with the admin's password → `deleteStudent(currentAdmin.id, password, student.id)` → navigate to `/admin/users` with the notice "Deleted {name}.". Copy `DeleteAccountSection`'s dialog pattern.
- **After building:** run the `test-writer` agent (CLAUDE.md rule) with what was built and the expected behavior.

## Tests right now (2026-12-09, before slice 2)

`npx tsc -p .` and `npm run lint` pass. `npm test`: **8 tests fail**, expected after slice 1. The test-writer must update them; **don't edit tests yourself**:
- `auth/authApi.test.ts` (5):
  - seeded students' scores (now computed);
  - seeded admin shape (now has subjects and sets counts);
  - 2 score-sort tests;
  - "createAdmin 0 cards" (shape).
- `admin/users/pages/UsersPages.test.tsx` (2): score colors and paging, which depend on the new scores.
- `admin/content/pages/ContentPages.test.tsx` › "New Set form › reads Creating… while saving and ignores a second submit". Probably because `NewSetPage` now calls `createSet(subject.id, values, user?.id)` with a 3rd argument. Check whether the test spies on the call's arguments.

**Tests that sometimes fail, but not because of this work:** "admin nav › opens the Subjects page from the nav", AdminDashboard "opens from /admin" and 2 TestPages tests. They fail only in full runs, because the heavy admin dashboard and the machine's load make pages appear later than the tests wait. Each passes alone. Fixing them means changing the tests, so ask the user before sending them to the test-writer.

## Other loose ends from this session

- `.claude/contexts/test-todos.md` has 3 open items: the dashboard's "Cards by Admin" being renamed to "Created Cards" (dashboard work), the 5 old dashboard failures (they pass now; ask the user before ticking), and an invalid `?dir=` meaning "missing" (Claude suggested leaving it and ticking it).
- **App-wide loading spinner in `MainContent`: deferred until the backend** (user). Claude advised against replacing the `<Outlet>` with a spinner, because it would unmount the Users search box on every search. Its suggestion was to dim the page and overlay the Spinner only on navigation to a different pathname.
- **The test-writer has NOT been split** into a writer agent and a runner agent (recap open item). The user asked about it again; Claude offered to write the proposal, and the user hasn't answered yet.
- The admin dashboard's `STUDENT_ACTIVITY` could later be read from `mockStudentActivity` instead of keeping its own copy. Propose this; don't just do it.
- Users page work done this session (committed in `ad436cb` or since):
  - Search, sort and the Students/Admins switch live in the URL (`listParams.ts`) and **replace** the history entry. Back leaves Users; Back from a profile restores the list.
  - The search box follows URL changes it didn't make (`UsersToolbar.tsx`).
  - The Sort menu has 6 options (no separate direction button).
  - A `ListPanel` spinner shows while a page or search loads.
  - The Account link is gone from both navbars; the dashboards' bottom buttons are the way to Account Settings.
