-- Questions and answers. Each card belongs to a set. The API limits a set
-- to 30 cards.
CREATE TABLE flashcards (
  -- Also the order of cards in a set: new cards go at the end.
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Deleting a set deletes its cards.
  set_id     BIGINT NOT NULL REFERENCES sets (id) ON DELETE CASCADE,
  question   VARCHAR(300) NOT NULL CHECK (trim(question) <> ''),
  answer     VARCHAR(1000) NOT NULL CHECK (trim(answer) <> ''),
  -- The admin who made it. Empty if their account was deleted.
  created_by BIGINT REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Makes finding a set's cards, in order, fast.
CREATE INDEX flashcards_set_id ON flashcards (set_id, id);
