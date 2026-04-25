/**
 * Messages API functions
 * 
 * Handles sending and receiving encrypted messages
 */

import {
  GetMessagesResponse,
  SendMessageResponse
} from '../types';
import { apiClient } from './client';

/**
 * API Response wrapper
 */
interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

/**
 * Encrypted payload interface
 */
interface EncryptedPayload {
  v: number;
  alg: string;
  kdf: string;
  iv: string;
  ciphertext: string;
  aad?: string | null;
  sentAt: number;
}

/**
 * Send an encrypted message
 * 
 * @param conversationId - Conversation ID
 * @param recipientId - Recipient user ID
 * @param payload - Encrypted payload
 * @returns Message response with message ID and status
 */
export const sendMessage = async (
  conversationId: string,
  recipientId: string,
  payload: EncryptedPayload
): Promise<SendMessageResponse> => {
  const response = await apiClient.post<ApiResponse<SendMessageResponse>>('/messages', {
    conversationId,
    recipientId,
    payload,
  });

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to send message');
  }

  return response.data.data;
};

/**
 * Get messages for a conversation
 * 
 * @param conversationId - ID of the conversation
 * @param limit - Maximum number of messages to retrieve (default: 50)
 * @param offset - Offset for pagination (default: 0)
 * @returns Array of encrypted messages
 */
export const getMessages = async (
  conversationId: string,
  limit: number = 50,
  offset: number = 0
): Promise<GetMessagesResponse> => {
  const response = await apiClient.get<ApiResponse<GetMessagesResponse>>(
    `/messages/${conversationId}`,
    {
      params: { limit, offset },
    }
  );

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to fetch messages');
  }

  const data = response.data.data;
  return {
    messages: data.messages.map((msg: any) => ({
      id: msg.id,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      recipientId: msg.recipientId,
      ciphertext: (msg.payload as EncryptedPayload).ciphertext,
      iv: (msg.payload as EncryptedPayload).iv,
      timestamp: (msg.payload as EncryptedPayload).sentAt,
      status: msg.status,
      createdAt: new Date(msg.createdAt).getTime(),
    })),
  };
};

/**
 * Mark message as delivered
 * 
 * @param messageId - ID of the message
 */
export const markDelivered = async (messageId: string): Promise<void> => {
  const response = await apiClient.post<ApiResponse<{ message: string }>>(
    `/messages/${messageId}/delivered`
  );

  if (!response.data.ok) {
    throw new Error(response.data.error?.message || 'Failed to mark message as delivered');
  }
};

/**
 * Mark message as read
 * 
 * @param messageId - ID of the message
 */
export const markRead = async (messageId: string): Promise<void> => {
  const response = await apiClient.post<ApiResponse<{ message: string }>>(
    `/messages/${messageId}/read`
  );

  if (!response.data.ok) {
    throw new Error(response.data.error?.message || 'Failed to mark message as read');
  }
};

