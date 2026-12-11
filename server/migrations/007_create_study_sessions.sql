-- Finished study sessions: one row each time a student finishes studying a
-- set. Grades aren't saved, because Study Mode isn't scored.
CREATE TABLE study_sessions (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Deleting a student deletes their study sessions.
  user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- Empty if the set was deleted. The session still counts as activity.
  set_id     BIGINT REFERENCES sets (id) ON DELETE SET NULL,
  -- How many cards the set had. A set holds at most 30.
  card_count INTEGER NOT NULL CHECK (card_count BETWEEN 1 AND 30),
  started_at TIMESTAMPTZ NOT NULL,
  ended_at   TIMESTAMPTZ NOT NULL,

  CHECK (ended_at >= started_at)
);

-- Makes finding a student's study sessions, by date, fast.
CREATE INDEX study_sessions_user_id ON study_sessions (user_id, ended_at);

-- Makes finding a set's study sessions fast.
CREATE INDEX study_sessions_set_id ON study_sessions (set_id);
