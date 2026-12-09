# Test to-dos

## 2026-12-08: Admin content management (pagination, edit, delete, cards, renames)

- [ ] **Row Edit/Delete names lose their space** (client/src/features/admin/content/components/RowActions.tsx:31, DeleteAction.tsx:75)
  Tests: ContentPages.test.tsx › Subjects page › gives each row an Edit link and a Delete button named after the subject; › Subject page › names each set's Edit and Delete after the set; › Set page › names each card's Edit and Delete by its number, counting across pages
  Expected "Edit JavaScript" / "Delete card 3", got "EditJavaScript" / "Deletecard 3". Rule: each row has "Edit <name>" and "Delete <name>" (feature description).
  `Edit<span className="sr-only"> {name}</span>` puts the space at the start of the sr-only span. Accessible-name computation drops it, and browsers likely do too, because sr-only positions the span absolutely and the leading whitespace collapses.
  Suggested fix: move the space outside the span (`Edit <span className="sr-only">{name}</span>`) or use `aria-label`. SetPage.tsx:66 (the full-set "Add Card" text) has the same pattern and reads "Add Card(this set is full…"; the tests there only match /this set is full/, so they pass.

- [ ] **Open question: the content tables have no accessible name.** ContentTable renders a `<table>` without a caption or aria-labelledby, so the tables are found through their surrounding section ("All Subjects", "Sets"). This isn't required by the spec; consider `aria-labelledby` pointing at the list's h2.
