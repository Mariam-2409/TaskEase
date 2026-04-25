/**
 * Conversations Repository
 * 
 * Handles conversation CRUD operations in SQLite
 */

import { getDatabase } from '../db';
import { Conversation } from '../../types';

/**
 * Insert or update a conversation
 */
export const upsertConversation = async (conversation: {
  id: string;
  otherUserId: string;
  otherUsername: string;
  lastMessageAt?: number;
  createdAt: number;
}): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT OR REPLACE INTO conversations (id, other_user_id, other_username, last_message_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      conversation.id,
      conversation.otherUserId,
      conversation.otherUsername,
      conversation.lastMessageAt || null,
      conversation.createdAt,
    ]
  );
};

/**
 * Get all conversations
 */
export const getAllConversations = async (): Promise<Conversation[]> => {
  const db = await getDatabase();

  const result = await db.getAllAsync<{
    id: string;
    other_user_id: string;
    other_username: string;
    last_message_at: number | null;
    created_at: number;
  }>(
    `SELECT * FROM conversations 
     ORDER BY last_message_at DESC, created_at DESC`
  );

  return result.map((row) => ({
    id: row.id,
    user1Id: '', // Not stored locally
    user2Id: '', // Not stored locally
    participant: {
      id: row.other_user_id,
      username: row.other_username,
    },
    updatedAt: row.last_message_at || row.created_at,
    createdAt: row.created_at,
  }));
};

/**
 * Get conversation by ID
 */
export const getConversationById = async (conversationId: string): Promise<Conversation | null> => {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    id: string;
    other_user_id: string;
    other_username: string;
    last_message_at: number | null;
    created_at: number;
  }>(`SELECT * FROM conversations WHERE id = ?`, [conversationId]);

  if (!result) {
    return null;
  }

  return {
    id: result.id,
    user1Id: '',
    user2Id: '',
    participant: {
      id: result.other_user_id,
      username: result.other_username,
    },
    updatedAt: result.last_message_at || result.created_at,
    createdAt: result.created_at,
  };
};

/**
 * Update conversation last message timestamp
 */
export const updateConversationLastMessage = async (
  conversationId: string,
  lastMessageAt: number
): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE conversations SET last_message_at = ? WHERE id = ?`,
    [lastMessageAt, conversationId]
  );
};
