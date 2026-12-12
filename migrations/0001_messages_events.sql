CREATE TABLE IF NOT EXISTS shipsite_contact_messages(id TEXT PRIMARY KEY,path TEXT NOT NULL,payload TEXT NOT NULL,created_at TEXT NOT NULL,request_key TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS message_time ON shipsite_contact_messages(created_at);
CREATE TABLE IF NOT EXISTS shipsite_events(id TEXT PRIMARY KEY,name TEXT NOT NULL,path TEXT NOT NULL,props TEXT NOT NULL,occurred_at TEXT NOT NULL,sid TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS event_time ON shipsite_events(occurred_at);
