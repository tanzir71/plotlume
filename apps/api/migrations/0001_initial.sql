PRAGMA foreign_keys = ON;

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT NOT NULL UNIQUE,
  credits INTEGER NOT NULL DEFAULT 0,
  reserved_credits INTEGER NOT NULL DEFAULT 0 CHECK (reserved_credits >= 0),
  trial_granted INTEGER NOT NULL DEFAULT 0 CHECK (trial_granted IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX api_keys_account_active_idx ON api_keys(account_id, revoked_at);

CREATE TABLE charts (
  id TEXT PRIMARY KEY,
  opaque_id TEXT NOT NULL UNIQUE,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  chart_spec_json TEXT NOT NULL,
  card_json TEXT NOT NULL,
  theme_json TEXT,
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX charts_account_active_idx ON charts(account_id, deleted_at, created_at);

CREATE TABLE credit_reservations (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL CHECK (status IN ('reserved', 'settled', 'released', 'expired')),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  settled_at INTEGER
);
CREATE INDEX credit_reservations_account_status_idx
  ON credit_reservations(account_id, status, expires_at);

CREATE TABLE credit_ledger (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  balance_after INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX credit_ledger_account_created_idx ON credit_ledger(account_id, created_at);

CREATE TABLE usage_events (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  chart_id TEXT REFERENCES charts(id),
  mode TEXT NOT NULL CHECK (mode IN ('flash', 'pro')),
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  weighted_tokens INTEGER NOT NULL DEFAULT 0 CHECK (weighted_tokens >= 0),
  credits_charged INTEGER NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed')),
  error_code TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX usage_events_account_created_idx ON usage_events(account_id, created_at);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  external_order_id TEXT NOT NULL UNIQUE,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  variant_id TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0),
  total_amount INTEGER NOT NULL CHECK (total_amount > 0),
  refunded_amount INTEGER NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0 AND refunded_amount <= total_amount),
  refunded_credits INTEGER NOT NULL DEFAULT 0 CHECK (refunded_credits >= 0 AND refunded_credits <= credits),
  status TEXT NOT NULL CHECK (status IN ('paid', 'reversed')),
  created_at INTEGER NOT NULL,
  reversed_at INTEGER
);

CREATE TABLE webhook_events (
  id TEXT PRIMARY KEY,
  external_event_id TEXT NOT NULL UNIQUE,
  event_name TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE rate_limit_buckets (
  account_id TEXT NOT NULL REFERENCES accounts(id),
  minute INTEGER NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (account_id, minute)
);
