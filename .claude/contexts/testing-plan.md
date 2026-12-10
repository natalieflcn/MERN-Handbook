# Testing Plan

Agreed with the user on 2026-12-10. Test at the end of each roadmap phase. When a phase is finished, remind the user what this table calls for and start once they say yes. Between phases, test only when they ask.

| Phase | What to test | Who |
|---|---|---|
| 5: API types | Type-check and existing tests | Main thread |
| 6: Express + database | Server starts, migrations and seeds run, constraints reject bad data | Main thread |
| 7: Login and permissions | Login, sessions, who can access what | Main thread + independent review |
| 8: Content routes | Create, edit, delete; drafts hidden from students and guests | Sonnet |
| 9: Study | Starting grades, finished sessions saved | Main thread |
| 10: Test Mode | Saving tests, scores, no duplicate submissions | Main thread + independent review |
| 11: Student dashboard | Nothing separate: tested together with Phase 12 | - |
| 12: Admin analytics and users | Phases 11 and 12: SQL totals against known data, admin-only access | Sonnet |
| 13: QA, before deployment | Full suite, security, main flows from start to finish | Independent review |

- **Main thread:** Claude writes and runs the tests in the conversation.
- **Sonnet:** the `test-writer` agent, for large batches of similar tests.
- **Independent review:** the `test-runner` agent (Opus), where mistakes could expose private data or corrupt scores.

Backend tests use Vitest + Supertest against a separate test database. Postman and pgAdmin are for manual checks and don't replace them. If they're connected through MCP later, use only the development database, read-only where possible.
