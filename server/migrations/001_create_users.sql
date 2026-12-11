-- Students and admins.
CREATE TABLE users (
  id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name                VARCHAR(60) NOT NULL CHECK (trim(name) <> ''),
  email               VARCHAR(254) NOT NULL,
  password            TEXT NOT NULL, -- the hash, never the password itself
  role                TEXT NOT NULL DEFAULT 'student'
                      CHECK (role IN ('student', 'admin')),
  password_changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One account per email, ignoring case: Ana@mail.com and ana@mail.com are
-- the same. It also makes finding a user by email fast.
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));
