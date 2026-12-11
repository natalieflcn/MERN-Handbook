-- Password reset links that haven't been used yet. Using one deletes it.
CREATE TABLE password_resets (
  -- A hash of the token in the link, never the token itself.
  reset_token TEXT PRIMARY KEY,
  -- Deleting a user deletes their reset links.
  user_id     BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL
);

-- Makes finding a user's reset links fast.
CREATE INDEX password_resets_user_id ON password_resets (user_id);
