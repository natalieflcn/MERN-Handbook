# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

SWE Handbook: a React + TypeScript / Express / PostgreSQL (raw SQL) flashcard interview-prep app, built frontend-first.

At the start of a session, read [contexts/recap.md](contexts/recap.md). It covers what has been built so far, the decisions made and their reasons, open items, and how this user likes to work. The `/refresh` skill rewrites it, first appending the previous version to [contexts/history.md](contexts/history.md). That file is an append-only archive of past recaps; read it only when you need older history, and never edit or trim it.

Before working on features, domain logic (Study Mode / Leitner, Test Mode, dashboard), or project setup, read [contexts/project-overview.md](contexts/project-overview.md). It holds the stack, commands, current state and domain rules.

**Tests run only when the user asks** (user's rule since 2026-12-10: the agent runs cost a lot of tokens and slowed the work). After building something, don't start the test agents or write tests. Run `npx tsc -p .`, `npm run lint` and the existing tests most affected by the change, report what they show, and keep a list of what is still untested in [contexts/recap.md](contexts/recap.md) so the user can ask for one batched run.

**At the end of each roadmap phase**, read [contexts/testing-plan.md](contexts/testing-plan.md). It says what to test and whether the main thread, the Sonnet agent or an independent review does it. Ask the user before starting.

When the user asks for tests:

- **By default, write and run them in the main thread.** Cover the 3–5 behaviors that matter most per feature.
- **Use the `test-writer` agent (Sonnet) for large batches**: several features at once, or code not read this session. It writes the tests, runs them and fixes its own test mistakes; failures that look like code bugs come back for the main thread to judge.
- **Use the `test-runner` agent (Opus) only for an independent review**, when the user asks or agrees to one.

**Brief an agent tightly**, so it doesn't have to explore: the exact source files, the 3–5 behaviors to cover, the domain rules that apply (copied in, not "read project-overview.md"), and one existing test file to imitate.

**Run only newly written or edited test files**, by path. Run the full suite only when the user asks for it. Show failures and totals only: `DEBUG_PRINT_LIMIT=0 npx vitest run <paths> 2>&1 | grep -E "FAIL|Error|^ +❯ src.*:[0-9]|Test Files|Tests  "`.

Agents only write test files (the runner also writes [contexts/test-todos.md](contexts/test-todos.md)). If the code changes while one is running, `SendMessage` it. Show the user any code bugs found and fix them with their approval. Don't change a test to make it pass.
