-- Broad topics, such as JavaScript. Each one holds sets of flashcards.
CREATE TABLE subjects (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(60) NOT NULL CHECK (trim(name) <> ''),
  -- The name as it appears in URLs: "javascript" in /study/javascript.
  -- "new" and "edit" are pages, so no subject can use them.
  slug        TEXT NOT NULL UNIQUE
              CHECK (slug <> '' AND slug NOT IN ('new', 'edit')),
  description VARCHAR(200) NOT NULL CHECK (trim(description) <> ''),
  status      TEXT NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft', 'published')),
  -- The admin who made it. Empty if their account was deleted.
  created_by  BIGINT REFERENCES users (id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One subject per name, ignoring case.
CREATE UNIQUE INDEX subjects_name_unique ON subjects (lower(name));
