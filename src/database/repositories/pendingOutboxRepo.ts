/**
 * Pending Outbox Repository
 * 
 * Handles pending messages queue for retry logic
 */

import { getDatabase } from '../db';

/**
 * Insert a pending message
 */
export const insertPendingMessage = async (message: {
  id: string;
  conversationId: string;
  recipientId: string;
  payloadText: string; // JSON string of encrypted payload
  createdAt: number;
}): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT INTO pending_outbox (id, conversation_id, recipient_id, payload_text, created_at, retry_count)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [message.id, message.conversationId, message.recipientId, message.payloadText, message.createdAt]
  );
};

/**
 * Get all pending messages
 */
export const getAllPendingMessages = async (): Promise<
  Array<{
    id: string;
    conversationId: string;
    recipientId: string;
    payloadText: string;
    createdAt: number;
    retryCount: number;
  }>
> => {
  const db = await getDatabase();

  const result = await db.getAllAsync<{
    id: string;
    conversation_id: string;
    recipient_id: string;
    payload_text: string;
    created_at: number;
    retry_count: number;
  }>(`SELECT * FROM pending_outbox ORDER BY created_at ASC`);

  return result.map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    recipientId: row.recipient_id,
    payloadText: row.payload_text,
    createdAt: row.created_at,
    retryCount: row.retry_count,
  }));
};

/**
 * Delete a pending message (after successful send)
 */
export const deletePendingMessage = async (messageId: string): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(`DELETE FROM pending_outbox WHERE id = ?`, [messageId]);
};

/**
 * Increment retry count for a pending message
 */
export const incrementRetryCount = async (messageId: string): Promise<void> => {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE pending_outbox SET retry_count = retry_count + 1 WHERE id = ?`,
    [messageId]
  );
};
