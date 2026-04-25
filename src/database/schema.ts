/**
 * SQLite Database Schema
 * 
 * Defines the local database schema for storing messages, conversations, and cached data
 * 
 * Implementation will be added in Phase 2
 */

/**
 * SQLite table creation statements
 * 
 * These will be executed when the database is initialized in Phase 2
 */

export const MESSAGES_TABLE = `
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  payload_text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'SENT',
  FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);
`;

export const CONVERSATIONS_TABLE = `
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  other_user_id TEXT NOT NULL,
  other_username TEXT NOT NULL,
  last_message_at INTEGER,
  created_at INTEGER NOT NULL
);
`;

export const PENDING_OUTBOX_TABLE = `
CREATE TABLE IF NOT EXISTS pending_outbox (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  payload_text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  retry_count INTEGER DEFAULT 0,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);
`;

/**
 * Indexes for better query performance
 */
export const INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON messages(conversation_id, created_at);',
  'CREATE INDEX IF NOT EXISTS idx_conversations_other_user ON conversations(other_user_id);',
  'CREATE INDEX IF NOT EXISTS idx_pending_outbox_conversation ON pending_outbox(conversation_id);',
];

/**
 * All table creation statements
 */
export const SCHEMA = [
  CONVERSATIONS_TABLE,
  MESSAGES_TABLE,
  PENDING_OUTBOX_TABLE,
  ...INDEXES,
];

