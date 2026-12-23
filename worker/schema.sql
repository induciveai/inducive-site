CREATE TABLE IF NOT EXISTS signups (
  email TEXT NOT NULL,
  list TEXT NOT NULL,
  created_at TEXT NOT NULL,
  internal INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (email, list)
);
