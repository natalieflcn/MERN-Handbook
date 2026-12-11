-- Finished tests: one row each time a student completes a test on a set.
CREATE TABLE test_sessions (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Deleting a student deletes their tests.
  user_id       BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- Empty if the set was deleted. The test stays in the student's history.
  set_id        BIGINT REFERENCES sets (id) ON DELETE SET NULL,
  -- Copied when the test is saved, so history can still name a deleted set.
  subject_name  VARCHAR(60) NOT NULL,
  set_name      VARCHAR(60) NOT NULL,
  -- Seconds allowed per question.
  timer_seconds INTEGER NOT NULL CHECK (timer_seconds BETWEEN 10 AND 300),
  started_at    TIMESTAMPTZ NOT NULL,
  ended_at      TIMESTAMPTZ NOT NULL,

  CHECK (ended_at >= started_at)
);

-- Makes finding a student's tests, by date, fast.
CREATE INDEX test_sessions_user_id ON test_sessions (user_id, ended_at);

-- Makes finding a set's tests fast.
CREATE INDEX test_sessions_set_id ON test_sessions (set_id);
