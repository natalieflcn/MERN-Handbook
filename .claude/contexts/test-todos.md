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
