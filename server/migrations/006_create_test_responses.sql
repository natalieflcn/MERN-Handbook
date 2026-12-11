-- The answers in a finished test: one row per question.
CREATE TABLE test_responses (
  -- Deleting a test deletes its answers.
  test_session_id BIGINT NOT NULL
                  REFERENCES test_sessions (id) ON DELETE CASCADE,
  -- 1 for the first question asked, 2 for the second, and so on.
  question_number INTEGER NOT NULL CHECK (question_number >= 1),
  -- Empty if the card was deleted.
  card_id         BIGINT REFERENCES flashcards (id) ON DELETE SET NULL,
  -- Copied when the test is saved, so history stays the same if the card is
  -- edited or deleted later.
  question        VARCHAR(300) NOT NULL,
  answer          VARCHAR(1000) NOT NULL,
  grade           INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 4),
  -- True if the timer ran out before the answer was revealed.
  expired         BOOLEAN NOT NULL DEFAULT false,
  -- How long the timer ran, in milliseconds.
  clock_ms        INTEGER NOT NULL CHECK (clock_ms >= 0),

  PRIMARY KEY (test_session_id, question_number),
  -- A test asks each card once.
  UNIQUE (test_session_id, card_id),
  -- An expired question is always graded 1.
  CHECK (NOT expired OR grade = 1)
);

-- Makes finding a card's answers fast.
CREATE INDEX test_responses_card_id ON test_responses (card_id);
