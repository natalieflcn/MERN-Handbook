-- A student can't start two tests at the same moment, so two with the same
-- start time are one test saved twice: its first save worked, but the
-- reply never arrived and the student tried again.
ALTER TABLE test_sessions
  ADD CONSTRAINT test_sessions_start_unique UNIQUE (user_id, started_at);
