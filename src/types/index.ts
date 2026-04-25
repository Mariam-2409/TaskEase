/**
 * Centralized TypeScript type definitions for the secure messaging application
 * 
 * This file contains all shared types used across the application.
 */

// User types
export interface User {
  id: string;
  username: string;
}

export interface UserWithKey extends User {
  publicKey?: string;
}

// Authentication types
export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  password: string;
  confirmPassword: string;
}

// Conversation types
export interface Conversation {
  id: string;
  user1Id: string;
  user2Id: string;
  participant?: User;
  lastMessage?: Message;
  updatedAt: number;
  createdAt: number;
}

// Message types
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  ciphertext: string; // Base64 encoded encrypted message
  iv: string; // Base64 encoded initialization vector
  plaintext?: string; // Decrypted message (stored locally after decryption)
  timestamp: number; // Unix timestamp in milliseconds
  status: MessageStatus;
  createdAt: number;
}

export enum MessageStatus {
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ',
}

// Key types
export interface KeyPair {
  publicKey: string; // Base64 encoded
  privateKey: string; // Base64 encoded (never transmitted)
}

export interface PublicKeyResponse {
  publicKey: string;
  createdAt: string;
}

// API Request/Response types
export interface SendMessageRequest {
  conversationId: string;
  ciphertext: string;
  iv: string;
  timestamp: number;
}

export interface SendMessageResponse {
  messageId: string;
  status: 'sent';
}

export interface GetMessagesResponse {
  messages: Message[];
}

export interface GetConversationsResponse {
  conversations: Conversation[];
}

export interface GetUsersResponse {
  users: User[];
}

// Database types (for local SQLite)
export interface LocalMessage {
  id: string;
  conversationId: string;
  senderId: string;
  ciphertext: string;
  iv: string;
  plaintext?: string;
  timestamp: number;
  status: MessageStatus;
  createdAt: number;
}

export interface LocalConversation {
  id: string;
  user1Id: string;
  user2Id: string;
  participantUsername: string;
  lastMessageText?: string;
  lastMessageTimestamp?: number;
  createdAt: number;
}

export interface LocalUser {
  id: string;
  username: string;
  publicKey?: string;
  cachedAt: number;
}

export interface PendingMessage {
  id: string;
  conversationId: string;
  ciphertext: string;
  iv: string;
  timestamp: number;
  retryCount: number;
  createdAt: number;
}

