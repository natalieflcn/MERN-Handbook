# Current feature: admin content management (Phase 4)

## To do

- **Fade out the green notices after 3 seconds.** The user asked for this on 2026-12-08; it isn't built yet.
  - Which notices: the confirmation under the page title on the admin content pages. That covers "Subject created.", "Set created.", "Changes saved.", "Card saved." and "Deleted X.", all passed through `useNotice` and shown by `AdminPageHeader` → `FormStatus`.
  - Follow the expiry notice in a running test (Test Mode), which already fades out after 3 seconds. Reuse its timing and motion handling (`motion-safe`) rather than inventing new ones.
  - The `role="status"` region has to stay in the page so the next notice is still announced: clear its text after the fade, don't remove the element.
  - A new notice (such as a second row delete) restarts the 3 seconds.
