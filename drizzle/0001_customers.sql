CREATE TABLE customer_accounts (user_id TEXT PRIMARY KEY, email TEXT NOT NULL, created_at TEXT NOT NULL, last_audit_at TEXT, audit_token TEXT);
--> statement-breakpoint
CREATE TABLE customer_files (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, storage_key TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE customer_audits (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL, report_count INTEGER NOT NULL, storage_prefix TEXT NOT NULL);
