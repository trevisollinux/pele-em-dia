CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub text NOT NULL UNIQUE,
  email text NOT NULL DEFAULT '',
  name text NOT NULL DEFAULT '',
  consent_version text NOT NULL,
  consent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS diaries (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  version bigint NOT NULL DEFAULT 1,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Lembretes: um registro por aparelho, com ou sem conta.
CREATE TABLE IF NOT EXISTS reminders (
  endpoint text PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  tz text NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reminders_user ON reminders (user_id);
-- slot: 0 de manhã, 1 à noite. counts: cuidados de segunda a domingo. remaining: quantos faltam em day.
CREATE TABLE IF NOT EXISTS reminder_times (
  endpoint text NOT NULL REFERENCES reminders(endpoint) ON DELETE CASCADE,
  slot smallint NOT NULL,
  at time NOT NULL,
  counts smallint[] NOT NULL DEFAULT '{0,0,0,0,0,0,0}',
  day date,
  remaining smallint NOT NULL DEFAULT 0,
  sent date,
  PRIMARY KEY (endpoint, slot)
);
