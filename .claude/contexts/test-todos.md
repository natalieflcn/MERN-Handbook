# Test to-dos

## 2026-12-08: Admin content management (pagination, edit, delete, cards, renames)

- [x] **Row Edit/Delete names lose their space** (client/src/features/admin/content/components/RowActions.tsx:31, DeleteAction.tsx:75)
  Tests: ContentPages.test.tsx › Subjects page › gives each row an Edit link and a Delete button named after the subject; › Subject page › names each set's Edit and Delete after the set; › Set page › names each card's Edit and Delete by its number, counting across pages
  Expected "Edit JavaScript" / "Delete card 3", got "EditJavaScript" / "Deletecard 3". Rule: each row has "Edit <name>" and "Delete <name>" (feature description).
  `Edit<span className="sr-only"> {name}</span>` puts the space at the start of the sr-only span. Accessible-name computation drops it, and browsers likely do too, because sr-only positions the span absolutely and the leading whitespace collapses.
  Suggested fix: move the space outside the span (`Edit <span className="sr-only">{name}</span>`) or use `aria-label`. SetPage.tsx:66 (the full-set "Add Card" text) has the same pattern and reads "Add Card(this set is full…"; the tests there only match /this set is full/, so they pass.

- [x] **Open question: the content tables have no accessible name.** ContentTable renders a `<table>` without a caption or aria-labelledby, so the tables are found through their surrounding section ("All Subjects", "Sets"). This isn't required by the spec; consider `aria-labelledby` pointing at the list's h2.

## 2026-12-08: Admin content: fading notices, table names, Browse links, New Card label, no Archived

- [x] **New Card only clears the form after the first card added** (client/src/features/admin/content/useContentForm.ts:38-42)
  Test: ContentPages.test.tsx › New Card form › clears the form after every card added, not only the first
  Expected Question and Answer empty after the 2nd add, got the typed text ("Q2?") still in the fields. The card is saved; only the reset is missing. Rule: New Card "stays here afterwards with the form cleared, since cards are usually written several in a row" (NewCardPage.tsx comment and the useContentForm contract).
  The reset effect depends on `isSubmitSuccessful`, but `reset(undefined, { keepIsSubmitSuccessful: true })` keeps it `true`, so on the next successful submit it doesn't change and the effect never runs again. This was already there before this change (useContentForm isn't in the diff); it shows up now because the old tests only checked clearing after the first add.
  Suggested fix: key the reset to each success instead of the flag, e.g. reset in the effect when `saved` changes (it's a new object every add), or call `reset()` after `setSaved` once the submit has settled (`formState.isSubmitSuccessful` + `submitCount` in the deps).

- [x] **Open question: 14 Edit Subject tests wait for an h1 "Edit Subject"** (client/src/features/admin/content/pages/EditSubjectPage.tsx:19)
  Tests: ContentPages.test.tsx › Edit Subject form › (12 tests through `open()`), › Subjects page › opens a subject's edit page from its row, › Subject page › opens the New Set page and the Edit Subject page from the header, › URLs from slugs › keeps a seeded subject's URL after a case-only rename / saves a new subject by id…
  The page title is now `Edit ${subject.name}` ("Edit JavaScript"). It's in the diff but wasn't part of the changes the test-writer was asked to cover, so the tests were left alone. If the new title is intended, update `open()` and the other `heading("Edit Subject")` waits to `heading(\`Edit ${name}\`)` (Edit Set still says "Edit Set": decide whether it should match).

## 2026-12-09: New Card form disabled when the set is full

- [x] **Open question: Create Admin Account section renamed to "Create New Admin"** (client/src/features/account/components/CreateAdminSection.tsx:40)
  Test: AccountSettings.test.tsx › Account Settings › lets an admin create another admin who can log in
  Expected a region named "Create Admin Account", got none (the section title is now "Create New Admin"). This edit appeared in the working tree during the test run. It isn't part of the New Card feature, so the test was left alone. If the rename is intended, update `section("Create Admin Account")` in that test (and the "Create Admin Account" wording in project-overview.md and the AccountSettings.tsx comment).

## 2026-12-09: Admin Users page (draft) and student profile placeholder

- [x] **Open question: seeded emails keep accented letters** (client/src/features/auth/authApi.ts, `seedMockStudents`)
  Tests: none (the seeded order and names are checked in authApi.test.ts › student list › seeds 25 students, newest first, ten to a page)
  "Tomás Silva" and "Chloé Dubois" get `tomás.silva@example.com` and `chloé.dubois@example.com`. This follows the description (lowercased, spaces to dots), but real systems often reject or normalize non-ASCII local parts. Decide whether to strip accents (e.g. `normalize("NFD").replace(/\p{Diacritic}/gu, "")`) or leave them.
- [x] **Follow-up: Users page and listStudents tests will need redoing after the redesign** (search, sort, Students/Admins switch, `listUsers` with options)
  Tests: UsersPages.test.tsx › Users page › (all), authApi.test.ts › student list › (all), loaders.test.ts › usersLoader › (all)
  These were written against the draft API (`listStudents(page)`, students only, newest first) and will break or go stale when it becomes `listUsers(options)`. Rerun the test-writer once the new version is built.

## 2026-12-09: Admin dashboard (dummy data)

- [x] **Open question: Most Improved says "+1 pts" for a one-point gain** (client/src/features/admin/dashboard/components/AdminDashboardTables.tsx, MostImproved's Gain cell)
  Tests: none pin it (AdminDashboardTables.test.tsx › MostImproved checks "+14 pts")
  The rest of the dashboard pluralizes with `plural()`. "pts" is an abbreviation, so "+1 pts" may be fine; decide whether a gain of 1 should read "+1 pt".
  No longer applies: Most Improved was removed from the admin dashboard (2026-12-09).
- [x] **Open question: the dashboard's dummy admins aren't the Users page's seeded admins** (client/src/features/admin/dashboard/mockAdminData.ts, `ADMINS`, vs client/src/features/auth/authApi.ts, `SEED_ADMINS`)
  Tests: none
  The dummy students match the Users page's seeded students (same names and join days), but Cards by Admin lists Riley Park, Marcus Reid, Elena Vos and Theo Grant, while the Users page seeds Nina Ortiz, Marcus Reid, Elena Petrova, Kofi Asante, Ruth Abernathy and Daniel Park (with different card counts). Decide whether the admin rows should match too, now that the Users page has admins.
  Resolved: the dashboard's admins now come from authApi.listAdmins, so Cards by Admin lists the seeded admins with their real card counts (2026-12-09).

## 2026-12-09: Admin dashboard (real people and content, dummy activity)

- [x] **Open question: "Cards by Admin" panel renamed to "Created Cards"** (client/src/features/admin/dashboard/components/AdminDashboardTables.tsx:288, `CardsByAdmin`'s `title`)
  Tests: AdminDashboardTables.test.tsx › CardsByAdmin › shows each admin's email, cards created and join date; AdminDashboard.test.tsx › admin dashboard page › shows the study and test calendars, then the six tables, in order / fills each table with the loader's rows / shows the seeded people and content / links each admin to their profile, without a View Profile link
  Expected a region named "Cards by Admin" (the change brief: "Cards by Admin columns: Admin, Email, Cards Created, Joined" and the six-table order ending in "Cards by Admin"), got "Created Cards". The title, and a shorter ⓘ text ("How many cards each admin has created."), changed in the working tree while the tests were being written, and nobody mentioned it. The tests were left failing.
  If the rename is intended, change "Cards by Admin" to "Created Cards" in `TABLES` and `section("Cards by Admin")` in AdminDashboard.test.tsx, and in `panel("Cards by Admin")` in AdminDashboardTables.test.tsx. Note the component is still called `CardsByAdmin` and the loader field `cardsByAdmin`; "Created Cards" also sits close to the summary tile "Cards Created".
  Resolved: the user chose "Cards Created by Admins"; the 5 tests now use that title and also check the current ⓘ text (2026-12-09).

## 2026-12-09: Admin Users page redesign (Students/Admins, search, sort, admin profiles)

- [x] **Resolution note for "seeded emails keep accented letters" (2026-12-09 Admin Users page draft, above):** the user chose to strip the accents. authApi.ts now gives `tomas.silva@example.com` / `chloe.dubois@example.com` and keeps the accents in the names. Covered by authApi.test.ts › seedMockUsers › strips accents from seeded emails but keeps them in names, and UsersPages.test.tsx › Students list › shows an accented name with its accent-free seeded email. The test-writer only appends to this file, so tick that item, and the "Users page and listStudents tests will need redoing" follow-up under the same heading (now done), when you review this.

- [x] **Sort, search and list changes replace the history entry instead of pushing a sort change** (client/src/features/admin/users/pages/UsersPage.tsx:23-27)
  Test: UsersPages.test.tsx › sorting › adds a history entry, so Back returns to the previous sort
  Expected Back after picking "Sort: Name Z–A" to return to /admin/users, got no movement (URL stays ?sort=name&dir=desc), because `change` always calls `setSearchParams(..., { replace: true })`. Rule: the feature brief says the search box updates the URL "with replace" and picking a sort "updates the URL with push". UsersPage.tsx changed during the test run (its new comment says every change replaces, so Back leaves the Users page), so this may be an intended change the brief didn't mention. Unsure.
  Suggested fix: if push for sorts and list switches is still wanted, restore the `replace` parameter (`(next, replace = false)`) and pass `true` only from the search debounce. If replace everywhere is intended, change that test to expect Back to leave the Users page.

- [x] **The search box keeps old text when the URL changes under it, then writes it back** (client/src/features/admin/users/components/UsersToolbar.tsx:31-39)
  Test: UsersPages.test.tsx › URL changes from outside the toolbar › clears the search box and keeps the plain list after the nav's Users link
  On /admin/users?q=maya, clicking the nav's Users link goes to /admin/users, but the box still says "maya" (its state is only set from the URL on mount) and 300 ms later the debounce effect sees "maya" ≠ "" and replaces the URL with ?q=maya again. Expected the box to show "" and the URL to stay /admin/users. Not stated in the brief, so unsure. The same thing would happen after Back between two list URLs if sort changes push again (item above).
  Suggested fix: resync the text when `options.query` changes from outside, e.g. keep the last URL query in a ref and `setText(options.query)` when it differs, or key UsersToolbar by the search string so it remounts on each URL change (that also drops focus, so the ref approach is gentler).

- [ ] **Open question: an invalid `dir` is treated as missing.** `?sort=name&dir=sideways` gives Name A–Z (dir falls back to defaultDirection), not newest joined. The brief only says a missing dir takes the default and an unknown sort+direction pair falls back to newest joined. Not tested; decide which you want.

- [x] **Not from this feature: 5 admin dashboard tests fail in the full run** (AdminDashboard.test.tsx, 4 tests; AdminDashboardTables.test.tsx › CardsByAdmin › shows each admin's email, cards created and join date)
  They can't find a region named "Cards by Admin", and one section-order assertion differs. Those test files changed at 15:04 and 17:30, during this run, so this looks like work in progress elsewhere. Left alone.

- [x] **Resolution note for the two Users items above (tick both):**
  - History: the user decided every search, sort and Students/Admins change replaces the history entry. The push test is replaced by UsersPages.test.tsx › sorting / switching lists › replaces the history entry, so Back leaves Users for the page before it, and › switching lists › takes one Back to leave Users after a search, a sort and a switch. All pass.
  - Search box: fixed in UsersToolbar.tsx (the box follows URL changes it didn't make). › URL changes from outside the toolbar › clears the search box … after the nav's Users link passes. Added › searching › keeps the text as typed across a pause, trailing space included ("maya " then "c" reads "maya c").

## 2026-12-09: Admin content search and sort (Subjects list, a subject's Sets list)

- [x] **Pending: page-level search and sort tests for Subjects and Sets.** Held back on purpose while the layout changes (a toolbar with search and a Sort menu above ListPanel; ListPanel's `search` prop removed). Once it lands, cover it in ContentPages.test.tsx: the "Search subjects" / "Search sets" boxes and the Sort menu (subjects: name A–Z/Z–A, sets most/fewest; sets: title A–Z/Z–A, cards most/fewest); the count and "Showing" text follow the matches; page 2 of a search or sort stays within it; deleting a row while searching reloads within the search; `No subjects match “q”.` / `No sets match “q”.` with the trimmed text; clearing the box shows everything again; nothing requested until typing pauses; search and sort aren't in the URL and are gone after leaving and coming back; moving straight to another subject (SetsList keyed by subject id) starts with no search or sort; the Sets search only finds that subject's sets. A first version of the search tests was written and passed against the old layout (search inside ListPanel's header), then removed at the coordinator's request.

- [x] **Pending, page-level: 6 existing ContentPages tests still expect creation order** (the intended change to name/title A–Z by default). ContentPages.test.tsx › pagination › shows ten subjects a page… / goes to another page without putting the page in the URL / pages a subject's sets; › deleting from a row › stays on the same page after deleting a row there / shows the page before after deleting the only row on the last page; › Browse links › opens the subject's page with its sets from Browse. Update them to alphabetical order in the page-level run. (The contentApi.test.ts equivalents are already updated.)

- [x] **Open question: "Extra 10" sorts before "Extra 2".** Name and title sorting uses `localeCompare(…, { sensitivity: "base" })` without `numeric: true` (client/src/features/content/contentApi.ts, `sortRows`), so A–Z gives Extra 1, Extra 10, Extra 11, Extra 2, … The coordinator's brief describes exactly this, so it isn't recorded as a bug, but names like "Week 2" / "Week 10" or "Part 1…12" would read oddly. No test depends on this order either way. If natural order is wanted, add `numeric: true` (Postgres needs an ICU collation with `kn-true` or a different ORDER BY for the same result).
  Resolved (2026-12-09): the user chose natural order. `sortRows` now passes `numeric: true`, so "Extra 2" comes before "Extra 10". Covered by contentApi.test.ts › natural name order. ContentPages.test.tsx › pagination › pages a subject's sets now expects Extra 10, Promises & Async, Variables & Scope on page 2.

- [x] **Not from this feature: failures in the full run.** ContentPages.test.tsx › New Set form › reads Creating… while saving and ignores a second submit (createSet now gets a third `createdByUser` argument); authApi.test.ts (5) and UsersPages.test.tsx › Students list (2), all from the other session's uncommitted authApi work. Earlier in this run, Study.test.tsx (7), StudySessionPage.test.tsx (1) and TestPages.test.tsx (1) also failed. They couldn't find subject headings while the Study and Test pages were being reworked elsewhere (new StudyHome/TestHome, SubjectLayout and loaders changes), and by the final full run they passed. Left alone.

- [x] **Follow-up, same run (tick the two "Pending" items above once you've read this):** the toolbar landed during this run, so the page-level tests are now written. ContentPages.test.tsx › searching and sorting subjects (18 tests) and › searching and sorting a subject's sets (12), against ListToolbar (search box plus "Sort by" menu above the panel, `announceCount`) and the Sets labels "Sort: Name A–Z / Name Z–A". The 6 creation-order tests are updated to A–Z. All pass. Correction to the "Extra 10" item: one test now depends on the non-numeric order, ContentPages.test.tsx › pagination › pages a subject's sets (page 2 = Extra 9, Promises & Async, Variables & Scope). Update it if `numeric: true` is adopted. The final full run also showed new failures in admin/users/loaders.test.ts › userLoader › sends the student the URL names and UsersPages.test.tsx › profile page (2): Users work in progress elsewhere, left alone.

## 2026-12-09: Admin user profile pages (/admin/users/:userId)

No code issues found; the full suite passes (1528 tests). Open questions:

- [x] **Open question: the student forms say "your" about the student.** (client/src/features/admin/users/components/StudentProfileSection.tsx, StudentPasswordSection.tsx, which reuse `validateName` / `validateConfirmPassword` from features/auth/validation.ts)
  Tests: UsersPages.test.tsx › student profile › Profile › checks the fields on submit like Account Settings; › Password › shows the Account Settings messages on submit and changes nothing
  An admin editing Sam Okafor sees "Enter your name." and "Confirm your password.". The brief said to validate as Account Settings does, so the tests pin these messages. If the admin's forms should read "Enter a name." / "Confirm the password.", give the validators an optional wording and update those two tests. (The Delete dialog's "Enter your password." is right: it is the admin's own password.)

- [x] **Open question: the Delete Student dialog keeps the typed password and its error after Cancel.** (client/src/features/admin/users/components/DeleteStudentSection.tsx: the useAuthForm state isn't reset when the dialog opens)
  Tests: none (read from the code, not checked). Delete Account behaves the same way. Decide whether reopening should start empty.

- [x] **Open question: Profile and Password sit side by side at every width.** (client/src/features/admin/users/components/StudentProfile.tsx: `grid grid-cols-[3fr_2fr]` has no breakpoint prefix)
  Tests: none (layout only). On a phone the two panels would share a narrow row. If they should stack on small screens, use something like `lg:grid-cols-[3fr_2fr]`.

- [ ] **Not covered: the "Unknown subject" / "Unknown set" fallbacks in `listStudentTests`.** No seeded test can reach them without mocking `findSubject`. authApi.test.ts › listStudentTests › names every test from the study content, never the fallbacks checks that the seeded history never shows them.

- [x] **Follow-up: "name" wording (2026-12-09).** The admin content tests now use "Name" wording on both forms and both Sort menus, with messages "Enter a name." / "Keep the name to 60 characters or fewer." / "A subject with this name already exists." / "<Subject> already has a set with this name." The data fields are unchanged (sets still `title`, sort key "title"), so a later title → name field rename still needs a test pass (`s.title`, `sort: "title"`, `setTitlesAZ` in contentApi.test.ts and ContentPages.test.tsx). ContentPages.test.tsx › New Set form › reads Creating… while saving and ignores a second submit now passes, so that part of the "Not from this feature" item above is resolved. `tsc` now reports unused `statLabels`, `asAdmin` and `gate` in UsersPages.test.tsx (around line 1290), which is Users work in progress elsewhere. Left alone.

## 2026-12-09: Admin student profile fixes ("other" wording, dialog reset, Browse, empty review groups)

The three open questions above ("your" wording, Delete dialog keeps the password, panels on phones) are resolved and ticked: covered by validation.test.ts, UsersPages.test.tsx › Delete Student › reopening after closing without deleting, AccountSettings.test.tsx › Delete Account dialog reopened after closing, and useAuthForm.test.tsx (the layout fix uses `lg:` and can't be tested in jsdom).

- [x] **The Results button's screen-reader name loses its space** (client/src/features/test/components/TestHistory.tsx:301-302)
  Test: TestPages.test.tsx › test picker and setup › names each Results button after its attempt's date and time, with a space
  Expected "Results from Dec 6, 2026, 11:47 PM", got "Resultsfrom Dec 6, 2026, 11:47 PM". Rule: the space goes outside the sr-only span, as in RowActions.tsx and userCells.tsx (the 2026-12-08 "Row Edit/Delete names lose their space" fix). The bug was already there as "View Results<span> from …"; the old test only matched /^View Results/.
  Suggested fix: `Results <span className="sr-only">from {label}</span>`. SubjectSidebar.tsx:128 (`<span className="sr-only"> questions</span>`) and NewCardPage.tsx:49 (`<span className="sr-only"> of </span>`) use the same pattern; check those too.

- [x] **Open question: SubjectCard's "Browse" isn't part of its accessible name** (client/src/features/study/components/SubjectCard.tsx:37-42)
  Tests: SubjectList.test.tsx › links a card's name and its Browse button to the subject in the given section (pins the visible "Browse" and the aria-label "View {name} sets")
  The brief keeps the aria-label "View {name} sets", so this is intended. But voice-control users who say "click Browse" won't reach it (WCAG 2.5.3, Label in Name). SetCard uses `Browse {title}`. Consider `aria-label={\`Browse ${subject.name} sets\`}`.

- [x] **Note: a stale source comment.** client/src/features/admin/users/components/userCells.tsx:38 still said "View Profile" at the start of the run; the working tree now shows it updated to "View profile" (uncommitted).

- [x] **Not from this feature:** src/features/admin/content/components/SearchBox.test.tsx doesn't compile or run (it imports `./SearchBox`, which moved to src/components/ui/ in the in-progress ListToolbar/SearchBox move). It will be moved in that feature's test run.

## 2026-12-09: Natural name sorting (contentApi `sortRows`, `numeric: true`)

No code issues found. The "Extra 10" open question under the 2026-12-09 content search and sort heading is ticked, with a resolution note.

- [ ] **Open question: names that start with a digit come before letters.** (client/src/features/content/contentApi.ts, `sortRows`)
  Tests: none (behavior read from `localeCompare`, not pinned)
  With `localeCompare`, "3D Graphics" sorts before "arrays" in A–Z (digits come before letters). The user's rule, "alphabetized by letter first; when numbers come into the picture, naturally sorted by number", most likely means letters compare alphabetically and digit runs by value, which is what the code does. It could also mean names that start with letters come before names that start with digits. Decide which one you mean, then pin it with a test.
- [ ] **Open question: leading zeros compare as equal.** With `numeric: true`, "Week 01" and "Week 1" compare as equal, so their order follows the rows' original order (creation order). Unlikely to matter. The Postgres ICU `kn-true` collation would need the same tiebreak if the order should be stable.

## 2026-12-10: Student list search and sort, and admin Subjects/Sets search and sort in the URL

Earlier items this work resolved (left as they are above; now passing): the Results button space (2026-12-09, TestHistory.tsx), SubjectCard's "Browse {name} sets" label, and the stale admin SearchBox.test.tsx (removed).

- [x] **Clearing or retyping the search while the previous search is still loading gets lost** (client/src/components/ui/SearchBox.tsx:35 and :49, with useListQuery)
  Test: ContentPages.test.tsx › admin list search kept in the URL › searches what the box holds last, even when it's cleared while the previous search is still loading
  Expected URL "/admin/content" with an empty box and every subject after the user types "sql" and then clears the box while the "sql" load is pending. Got "/admin/content?q=sql", and the box refilled with "sql". Rule: the brief says the box sends `onSearch(trimmed)` 300 ms after typing pauses, so the last text typed should be what the list searches. In a data router, `useSearchParams` keeps the old `?q=` until the loader finishes, so the box compares "" with the old query "", sends nothing, and then follows the URL to "sql" when the load lands. Not reachable today (mock reads never delay), but it will be once there's a backend. Unsure because "doesn't send a search equal to `query`" is in the brief as written.
  Suggested fix: skip only when the text equals both `query` and the last search sent (`next === query && next === sent.current`), and set `sent.current = query` whenever the box follows `query` from outside, so Back doesn't trigger a repeat search. Or have the page pass the pending navigation's `q` as `query`.
- [x] **Open question: a page click during a pending sort or search is thrown away.** (SubjectsPage.tsx / SubjectPage.tsx, the table keyed by `location.search`)
  Test: none fails. ContentPages.test.tsx › searching and sorting subjects › reloads in the same order after deleting a row raced on this; it now waits for the new order first.
  While a new sort loads, the old table stays on screen, dimmed, with live page buttons. Page 2 is fetched with the old sort, then the new sort's page 1 replaces the table. With a slow backend, the click seems to do nothing. Consider disabling the page buttons while `searching` is true.
- [x] **Open question: the sidebar set links' accessible name runs together.** (client/src/features/study/components/SubjectSidebar.tsx:126-129)
  Test: StudyListSearch.test.tsx › the sidebar's set counts (matches only `/^Closures.*4 questions$/`)
  In jsdom the name is "Closures4 questions", because the title span and the count span sit side by side with no text between them. Browsers that treat flex items as blocks probably add a space, but that isn't guaranteed. A space or an sr-only separator between the two spans would remove the doubt; then pin "Closures 4 questions" exactly.
- [x] **Note: project-overview.md is stale on admin search and sort.** Its "Admin content search and sort" rule still says search and sort are "page state, not in the URL… reset when the page is left". This work puts them in the URL with replace (Back restores them; the Back links start fresh). Update the rule, and add the student lists' search and sort (/study, /test, a subject's sets; sidebar not filtered).

## 2026-12-10: Error pages, tab titles, nav, scrolling, and the whole frontend before the backend

The unticked items above that remain are still open on purpose: an invalid `?dir=`, the "Unknown subject/set" fallback (leave), and digit-first names and leading zeros in natural sort (user: keep as is).

- [x] **The search box keeps a search that a nav link cancelled** (client/src/components/ui/SearchBox.tsx:34-43)
  Test: ContentPages.test.tsx › admin list search kept in the URL › clears the box when the nav link opens the plain page while a search is still loading
  On /admin/content, type "sql" and, while that search loads, click the nav's Subjects link. Expected an empty box over the full list; got the full list with "sql" still in the box, and nothing searches for it. Rule: links without `?q=` start fresh. Unsure how much it matters: mock reads never delay, so it can't be seen until there's a backend.
  The box follows `query` only when `query` changes, and here it was "" before and after, so `sent` stays "sql".
  Suggested fix: have the page also pass SearchBox the location's key, and follow `query` when the key changes and `query !== sent`.
- [x] **Follow-up: move the test timeouts to the shared setup.** Tests failed only in full runs because one slow role query could use up Testing Library's 1 s wait, and longer tests passed Vitest's 5 s limit. The heavy files now raise both at the top (`vi.setConfig`, `configure`). Suggested: `testTimeout` in vite.config.js and `configure({ asyncUtilTimeout })` in src/test/setup.ts, which the test agents can't edit; then remove the per-file copies.

## 2026-12-11: Phase 7 review (login and permissions, server)

No code bugs found. server/test/auth.test.ts and permissions.test.ts pass (62/62). The guard hook (.claude/hooks/guard-test-files.mjs) lets the test-runner write only `client/src/**` tests, so none of the review's test changes or new tests could be written. They're in the review report for the main thread to add.

- [ ] **Follow-up: let the test-runner write server tests.** Allow `server/test/**/*.test.ts` in guard-test-files.mjs so backend reviews can add their tests themselves.
- [ ] **Open question: changing your email doesn't ask for your password** (server/controllers/meController.ts:26-36, PATCH /api/v1/me)
  Test: none (no rule requires it)
  Someone holding a stolen login cookie can change the account's email to their own, then use Forgot password to set a new password. That logs the owner out everywhere, so the account is gone for good. Deleting the account and changing the password both need the password, but changing the email doesn't. Consider requiring `currentPassword` when `email` changes (400 with field, as confirmPassword does), and possibly emailing the old address.
- [ ] **Open question: reset links survive password and email changes** (server/models/userModel.ts:84-107, updateUser and updatePassword)
  Test: none (no rule covers it)
  A reset link that hasn't been used keeps working for its 30 minutes after the user changes their password (PATCH /me/password), after an admin sets a new one, and after either of them changes the email. If an admin changes a student's email because the old mailbox was compromised, a link already sent there still works. Consider `DELETE FROM password_resets WHERE user_id = $1` in updatePassword, and in updateUser when the email changes.

## 2026-12-11: Phase 10 review (Test Mode: saving tests, scores, no duplicates)

No code bugs that corrupt scores or history. server/test/testMode.test.ts (28, two strengthened) and the new server/test/testModeReview.test.ts (13) pass: 41/41.

- [ ] **Open question: a start time that matches a test on another set gives 404 "This test doesn't exist."** (server/models/testSessionModel.ts:148-169, then server/controllers/testSessionController.ts:108 via getTestWithResponses)
  Test: testModeReview.test.ts › retrying a save › saves nothing on another set when the start time matches a saved test, and leaves that test alone (asserts only a 4xx and that nothing is saved)
  POST /subjects/javascript/sets/other/test-sessions with the same `startedAt` as a saved Basics test. ON CONFLICT finds the Basics test, then getTest looks for it in set "other" and doesn't find it. Data stays correct (nothing saved, Basics unchanged), but the message is misleading. Only reachable from a buggy client, since one student can't start two tests at the same millisecond. Suggested: in the conflict branch, also select `set_id` and throw a 409 ("A test with this start time is already saved on another set.") when it differs.
- [ ] **Open question: the server accepts a test that leaves out cards still in the set** (server/controllers/testSessionController.ts:64-75)
  Test: none
  Rule: every card in the set appears exactly once. POST with 1 of a set's 3 cards saves a 1-question test, so a client could save only the cards graded 4. Not enforced on purpose, probably: a card added during the test is rightly missing, and the frontend always sends every card. Decide whether to refuse a test missing cards that existed at `startedAt` (flashcards would need a created_at), or keep trusting the client.
- [ ] **Open question: an expired answer keeps whatever clockMs it was sent** (server/utils/validateSession.ts:80-86)
  Test: none
  Rule: clockMs is the full timer if expired. `{ expired: true, grade: 1, clockMs: 5000 }` with a 30 s timer is saved as 5000, which would make the Track Record's fastest time wrong. Suggested: set clockMs to `timerSeconds * 1000` when expired (or refuse a lower one).
