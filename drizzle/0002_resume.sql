ALTER TABLE customer_audits ADD COLUMN draft_id TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX customer_audits_user_draft ON customer_audits(user_id,draft_id);
--> statement-breakpoint
ALTER TABLE customer_files ADD COLUMN upload_key TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX customer_files_user_upload ON customer_files(user_id,upload_key);
