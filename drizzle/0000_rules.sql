CREATE TABLE rule_versions (
 sequence INTEGER PRIMARY KEY AUTOINCREMENT,
 id TEXT NOT NULL UNIQUE,
 parent_id TEXT,
 status TEXT NOT NULL CHECK(status IN ('draft','reviewed')),
 rules_json TEXT NOT NULL,
 origin TEXT NOT NULL,
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL,
 reviewed_by TEXT,
 reviewed_at TEXT,
 note TEXT NOT NULL
);
