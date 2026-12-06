---
name: refresh
description: Archive the previous recap into .claude/contexts/history.md (append-only), then compile the current session's context (decisions, code state, open items, user preferences) into .claude/contexts/recap.md so a fresh session can pick up where this one left off. Run only when the user types /refresh.
disable-model-invocation: true
---

# /refresh: write a session recap

Goal: after this runs, the user will clear the conversation (`/clear`). The next Claude session starts with no memory of it, so `.claude/contexts/recap.md` must contain everything that session needs to continue the work without re-asking settled questions.

## Steps

1. **Read what already exists** so you update it, not duplicate it:
   - `.claude/contexts/recap.md` (the previous recap; keep anything still true)
   - `.claude/contexts/project-overview.md` (stable project facts and domain rules)
   - `.claude/contexts/current-feature.md`, if it has content
2. **Check the real state of the code** instead of trusting memory: list `client/src`, read files that changed this session, and run `npx tsc`, `npm run lint` and `npm run build` from `client/`. Record pass/fail.
3. **Update `project-overview.md`** only if stable facts changed (stack, commands, domain rules, "Current state"). Domain rules that the user settled belong there, not in the recap.
4. **Archive the old recap into `history.md` before overwriting it.** This step is required: the user keeps every past recap as the project's development history.
   - Skip this step only if `recap.md` is empty or missing.
   - Append with the shell, not by retyping or with the Write tool. This copies the text exactly and never overwrites earlier history:
     ```bash
     cd "<repo root>/.claude/contexts" && { printf '\n\n---\n\n<!-- Archived by /refresh on %s -->\n\n' "$(date '+%Y-%m-%d %H:%M')"; cat recap.md; } >> history.md
     ```
   - Never edit, reorder or trim existing content in `history.md`. It is append-only, oldest first.
   - Check that it worked: `history.md` should now be larger and end with the old recap's last lines (`tail history.md`). If the append failed, stop and tell the user instead of overwriting `recap.md`.
   - You don't need to read the whole of `history.md`; it grows without limit.
5. **Rewrite `.claude/contexts/recap.md`** using the template below. Write for yourself, a future Claude with zero context:
   - Be concrete: file paths, function and component names, exact behaviors.
   - Record decisions together with **why** they were made, and note any option the user rejected so it isn't proposed again.
   - Don't repeat project-overview content; link to it.
   - Drop items that are finished or no longer relevant. Keep it skimmable (aim for under ~150 lines).
6. **Tell the user** that the old recap was archived to `history.md` and the new recap is written. Claude cannot clear its own context, so ask them to run `/clear`. CLAUDE.md tells the next session to read the recap first.

## Template for recap.md

```markdown
# Session Recap

_Last updated: YYYY-MM-DD_

## Where things stand
One short paragraph: current roadmap phase, what was just finished, what's next.

## Code architecture (as built)
How the pieces fit together: routing, layouts, guards, auth, styling, folder conventions. Include file paths.

## Decisions and their reasons
- Decision: reason. (Rejected alternative, if any.)

## Open items
Unresolved questions, suggestions the user hasn't accepted or declined yet, known gaps.

## Working with this user
Preferences and corrections the user gave about how Claude should work.

## Verification status
Results of tsc / lint / build at the time of writing.
```
