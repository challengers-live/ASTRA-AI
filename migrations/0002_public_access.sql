CREATE TABLE IF NOT EXISTS astra_public_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_hash TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_astra_public_owner_thread
ON astra_public_messages(owner_hash, thread_id, id);

CREATE TABLE IF NOT EXISTS astra_api_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_hash TEXT NOT NULL,
  route TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_astra_api_events_owner_time
ON astra_api_events(owner_hash, created_at);
