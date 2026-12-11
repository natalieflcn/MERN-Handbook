-- Sets of flashcards. Each one belongs to a subject.
CREATE TABLE sets (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Deleting a subject deletes its sets.
  subject_id  BIGINT NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
  name        VARCHAR(60) COLLATE natural_sort NOT NULL
              CHECK (trim(name) <> ''),
  slug        TEXT NOT NULL CHECK (slug <> '' AND slug NOT IN ('new', 'edit')),
  description VARCHAR(200) NOT NULL CHECK (trim(description) <> ''),
  status      TEXT NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft', 'published')),
  -- The admin who made it. Empty if their account was deleted.
  created_by  BIGINT REFERENCES users (id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Two subjects can each have a "basics" set, but one subject can't have two.
  UNIQUE (subject_id, slug)
);

-- One set per name within a subject, ignoring case.
CREATE UNIQUE INDEX sets_name_unique ON sets (subject_id, lower(name));
