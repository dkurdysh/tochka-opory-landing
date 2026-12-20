-- Run once on PostgreSQL hosted in Russia. Application DB role needs only INSERT/SELECT.
CREATE TABLE IF NOT EXISTS waitlist (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  consent_version text NOT NULL,
  source text NOT NULL CHECK (source IN ('hero','final')),
  CONSTRAINT valid_email_length CHECK (char_length(email) BETWEEN 3 AND 254)
);
CREATE UNIQUE INDEX IF NOT EXISTS waitlist_email_unique ON waitlist (lower(email));
