# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

SWE Handbook: a React + TypeScript / Express / PostgreSQL (raw SQL) flashcard interview-prep app, built frontend-first.

At the start of a session, read [contexts/recap.md](contexts/recap.md). It covers what has been built so far, the decisions made and their reasons, open items, and how this user likes to work. The `/refresh` skill rewrites it, first appending the previous version to [contexts/history.md](contexts/history.md). That file is an append-only archive of past recaps; read it only when you need older history, and never edit or trim it.

Before working on features, domain logic (Study Mode / Leitner, Test Mode, dashboard), or project setup, read [contexts/project-overview.md](contexts/project-overview.md). It holds the stack, commands, current state and domain rules.

After implementing a feature (or a meaningful part of one), run the `test-writer` agent. Give it what was built, the files involved and the expected behavior. It only writes test files. When it reports code issues, show them to the user and fix them with the user's approval. Don't change its tests to make them pass. Open items it leaves go in [contexts/test-todos.md](contexts/test-todos.md).
