CREATE TABLE provider_settings (provider TEXT PRIMARY KEY, sealed_key TEXT, model TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL);
