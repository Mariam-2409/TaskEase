/**
 * Messages Repository
 * 
 * Handles message CRUD operations in SQLite
 */

import { getDatabase } from '../db';
import { Message, MessageStatus } from '../../types';

/**
 * Insert a message into the database
 */
export const insertMessage = async (message: {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  payloadText: string; // JSON string of encrypted payload
  createdAt: number;
  status: MessageStatus;
}): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT INTO messages (id, conversation_id, sender_id, recipient_id, payload_text, created_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      message.id,
      message.conversationId,
      message.senderId,
      message.recipientId,
      message.payloadText,
      message.createdAt,
      message.status,
    ]
  );
};

/**
 * Get messages for a conversation
 */
export const getMessagesByConversation = async (
  conversationId: string,
  limit: number = 50,
  offset: number = 0
): Promise<Message[]> => {
  const db = await getDatabase();

  const result = await db.getAllAsync<{
    id: string;
    conversation_id: string;
    sender_id: string;
    recipient_id: string;
    payload_text: string;
    created_at: number;
    status: string;
  }>(
    `SELECT * FROM messages 
     WHERE conversation_id = ? 
     ORDER BY created_at ASC 
     LIMIT ? OFFSET ?`,
    [conversationId, limit, offset]
  );

  return result.map((row) => {
    const payload = JSON.parse(row.payload_text);
    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      recipientId: row.recipient_id,
      ciphertext: payload.ciphertext,
      iv: payload.iv,
      timestamp: payload.sentAt,
      status: row.status as MessageStatus,
      createdAt: row.created_at,
    };
  });
};

/**
 * Update message status
 */
export const updateMessageStatus = async (
  messageId: string,
  status: MessageStatus
): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(`UPDATE messages SET status = ? WHERE id = ?`, [status, messageId]);
};

/**
 * Get message by ID
 */
export const getMessageById = async (messageId: string): Promise<Message | null> => {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    id: string;
    conversation_id: string;
    sender_id: string;
    recipient_id: string;
    payload_text: string;
    created_at: number;
    status: string;
  }>(`SELECT * FROM messages WHERE id = ?`, [messageId]);

  if (!result) {
    return null;
  }

  const payload = JSON.parse(result.payload_text);
  return {
    id: result.id,
    conversationId: result.conversation_id,
    senderId: result.sender_id,
    recipientId: result.recipient_id,
    ciphertext: payload.ciphertext,
    iv: payload.iv,
    timestamp: payload.sentAt,
    status: result.status as MessageStatus,
    createdAt: result.created_at,
  };
};
