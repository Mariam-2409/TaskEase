/**
 * Conversations API functions
 * 
 * Handles conversation creation and retrieval
 */

import { apiClient } from './client';
import { GetConversationsResponse, Conversation } from '../types';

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
 * Start a new conversation with a user
 * 
 * @param recipientId - ID of the user to start conversation with
 * @returns Conversation object with participant information
 */
export const startConversation = async (recipientId: string): Promise<Conversation> => {
  const response = await apiClient.post<ApiResponse<Conversation>>('/conversations/start', {
    recipientId,
  });

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to start conversation');
  }

  const conv = response.data.data;
  return {
    id: conv.id,
    user1Id: conv.user1Id,
    user2Id: conv.user2Id,
    participant: conv.otherUser,
    updatedAt: conv.lastMessageAt || new Date(conv.createdAt).getTime(),
    createdAt: new Date(conv.createdAt).getTime(),
  };
};

/**
 * Get all conversations for the current user
 * 
 * @returns Array of conversations with last message preview
 */
export const getConversations = async (): Promise<GetConversationsResponse> => {
  const response = await apiClient.get<ApiResponse<GetConversationsResponse>>('/conversations');

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to fetch conversations');
  }

  const data = response.data.data;
  return {
    conversations: data.conversations.map((conv: any) => ({
      id: conv.id,
      user1Id: conv.user1Id,
      user2Id: conv.user2Id,
      participant: conv.otherUser,
      updatedAt: conv.lastMessageAt || new Date(conv.createdAt).getTime(),
      createdAt: new Date(conv.createdAt).getTime(),
    })),
  };
};

/**
 * Get conversation details by ID
 * 
 * @param conversationId - ID of the conversation
 * @returns Conversation object with participant information
 */
export const getConversationById = async (conversationId: string): Promise<Conversation> => {
  const response = await apiClient.get<ApiResponse<Conversation>>(
    `/conversations/${conversationId}`
  );

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to fetch conversation');
  }

  const conv = response.data.data;
  return {
    id: conv.id,
    user1Id: conv.user1Id,
    user2Id: conv.user2Id,
    participant: conv.otherUser,
    updatedAt: conv.lastMessageAt || new Date(conv.createdAt).getTime(),
    createdAt: new Date(conv.createdAt).getTime(),
  };
};

