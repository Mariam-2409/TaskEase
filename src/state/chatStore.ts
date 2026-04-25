/**
 * Chat State Store (Zustand)
 * 
 * Manages conversations, messages, and contacts
 * 
 * Implementation will be added in Phase 2
 */
import { create } from 'zustand';
import { Conversation, Message, MessageStatus, User } from '../types';
import { generateUUID } from '../utils/uuid';

interface ChatState {
  activeConversationId: string | null;
  conversations: Conversation[];
  messages: Record<string, Message[]>; // keyed by conversationId
  contacts: User[];
  isLoadingMessages: boolean;
  pollingInterval: NodeJS.Timeout | null;
  setActiveConversation: (conversationId: string) => void;
  addMessage: (conversationId: string, message: Message) => void;
  loadMessages: (conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, recipientId: string, plaintext: string) => Promise<void>;
  startPolling: (conversationId: string) => void;
  stopPolling: () => void;
  loadContacts: () => Promise<void>;
  loadConversations: () => Promise<void>;
  startConversation: (recipientId: string) => Promise<Conversation>;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (conversationId: string, updates: Partial<Conversation>) => void;
}

/**
 * Chat store using Zustand
 * 
 * TODO (Phase 2): Implement actual chat logic
 * - Load conversations from API and local database
 * - Load messages for active conversation
 * - Sync messages between server and local database
 * - Handle message encryption/decryption
 */
export const useChatStore = create<ChatState>((set, get) => ({
  activeConversationId: null,
  conversations: [],
  messages: {},
  contacts: [],
  isLoadingMessages: false,
  pollingInterval: null,

  setActiveConversation: (conversationId: string) => {
    set({ activeConversationId: conversationId });
    get().loadMessages(conversationId);
    get().startPolling(conversationId);
  },

  addMessage: (conversationId: string, message: Message) => {
    const currentMessages = get().messages[conversationId] || [];
    // Avoid duplicates
    if (currentMessages.find((m) => m.id === message.id)) {
      return;
    }
    set({
      messages: {
        ...get().messages,
        [conversationId]: [...currentMessages, message].sort((a, b) => a.timestamp - b.timestamp),
      },
    });
  },

  loadMessages: async (conversationId: string) => {
    try {
      set({ isLoadingMessages: true });

    // 1. Load from local database first
      const { getMessagesByConversation } = await import('../database/repositories/messagesRepo');
      const localMessages = await getMessagesByConversation(conversationId, 100, 0);

    // 2. Fetch from API
      const { getMessages } = await import('../api/messages');
      const { requireAuth } = await import('./authStore');
      const currentUser = await requireAuth();

      const apiResponse = await getMessages(conversationId, 100, 0);
      const apiMessages = apiResponse.messages;

    // 3. Decrypt messages
      const { useKeyStore } = await import('./keyStore');
      const { decrypt } = await import('../crypto/encryption');
      const keyStore = useKeyStore.getState();

      // Get conversation to find recipient
      let conversation = get().conversations.find((c) => c.id === conversationId);
      if (!conversation) {
        // Try to load from local DB
        const { getConversationById } = await import('../database/repositories/conversationsRepo');
        conversation = await getConversationById(conversationId);
      }
      
      if (!conversation || !conversation.participant) {
        throw new Error('Conversation not found');
      }

      // For decryption, we need the other user's ID (the one we're talking to)
      const otherUserId = conversation.participant.id;

      // Ensure keys exist before deriving shared secret
      await keyStore.ensureKeysExist();

      // Derive AES key for decryption (using other user's ID)
      const aesKey = await keyStore.deriveSharedSecret(otherUserId, conversationId);

      // Decrypt messages
      const decryptedMessages: Message[] = [];
      const { markDelivered, markRead } = await import('../api/messages');
      const { updateMessageStatus } = await import('../database/repositories/messagesRepo');
      
      for (const msg of [...localMessages, ...apiMessages]) {
        try {
          // Skip if already decrypted
          if (msg.plaintext) {
            decryptedMessages.push(msg);
            continue;
          }

          // Decrypt
          const plaintext = await decrypt(msg.ciphertext, aesKey, msg.iv);
          const decryptedMsg: Message = {
            ...msg,
            plaintext,
          };
          
          // If this is a received message and not yet delivered/read, mark it
          if (msg.recipientId === currentUser.id && msg.status === MessageStatus.SENT) {
            try {
              await markDelivered(msg.id);
              await updateMessageStatus(msg.id, MessageStatus.DELIVERED);
              decryptedMsg.status = MessageStatus.DELIVERED;
              
              // Mark as read after a short delay
              setTimeout(async () => {
                try {
                  await markRead(msg.id);
                  await updateMessageStatus(msg.id, MessageStatus.READ);
                  // Update in state
                  const currentMessages = get().messages[conversationId] || [];
                  const updatedMessages = currentMessages.map((m) =>
                    m.id === msg.id ? { ...m, status: MessageStatus.READ } : m
                  );
                  set({
                    messages: {
                      ...get().messages,
                      [conversationId]: updatedMessages,
                    },
                  });
                } catch (error) {
                  console.error('Error marking message as read:', error);
                }
              }, 1000);
            } catch (error) {
              console.error('Error updating message status:', error);
            }
          }
          
          decryptedMessages.push(decryptedMsg);
        } catch (error) {
          console.error('Error decrypting message:', error);
          // Add message with error indicator
          decryptedMessages.push({
            ...msg,
            plaintext: '[Decryption failed]',
          });
        }
      }

      // 4. Merge and update state (remove duplicates by ID)
      // Also merge with existing messages to preserve any that weren't reloaded
      const existingMessages = get().messages[conversationId] || [];
      const allMessages = [...existingMessages, ...decryptedMessages];
      const uniqueMessages = Array.from(
        new Map(allMessages.map((m) => [m.id, m])).values()
      ).sort((a, b) => a.timestamp - b.timestamp);

      set({
        messages: {
          ...get().messages,
          [conversationId]: uniqueMessages,
        },
        isLoadingMessages: false,
      });
    } catch (error) {
      console.error('Error loading messages:', error);
      set({ isLoadingMessages: false });
      throw error;
    }
  },

  sendMessage: async (conversationId: string, recipientId: string, plaintext: string) => {
    try {
      const { requireAuth } = await import('./authStore');
      const { useKeyStore } = await import('./keyStore');
      const { encrypt } = await import('../crypto/encryption');
      const { sendMessage: sendMessageAPI } = await import('../api/messages');
      const { insertMessage } = await import('../database/repositories/messagesRepo');
      const { updateConversationLastMessage } = await import(
        '../database/repositories/conversationsRepo'
      );

      const currentUser = await requireAuth();

      // 1. Ensure keys exist before deriving shared secret
      const keyStore = useKeyStore.getState();
      await keyStore.ensureKeysExist();

      // 2. Derive AES key
      const aesKey = await keyStore.deriveSharedSecret(recipientId, conversationId);

      // 3. Encrypt message
      const { ciphertext, iv } = await encrypt(plaintext, aesKey);

      // 4. Create message payload
      const messageId = await generateUUID();
      const sentAt = Date.now();
      const payload = {
        v: 1,
        alg: 'AES-256-GCM',
        kdf: 'HKDF-SHA256',
        iv,
        ciphertext,
        aad: null,
        sentAt,
      };

      // 5. Send to backend
      const response = await sendMessageAPI(conversationId, recipientId, payload);

      // 6. Store in SQLite
      await insertMessage({
        id: response.messageId || messageId,
        conversationId,
        senderId: currentUser.id,
        recipientId,
        payloadText: JSON.stringify(payload),
        createdAt: sentAt,
        status: MessageStatus.SENT,
      });

      // 7. Update conversation last message
      await updateConversationLastMessage(conversationId, sentAt);

      // 8. Add to state (optimistic update)
      const message: Message = {
        id: response.messageId || messageId,
        conversationId,
        senderId: currentUser.id,
        recipientId,
        ciphertext,
        iv,
        timestamp: sentAt,
        status: MessageStatus.SENT,
        createdAt: sentAt,
        plaintext,
      };

      get().addMessage(conversationId, message);
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  startPolling: (conversationId: string) => {
    // Stop existing polling
    get().stopPolling();

    const { MESSAGE_POLLING_INTERVAL } = require('../config');
    const interval = setInterval(() => {
      get().loadMessages(conversationId);
    }, MESSAGE_POLLING_INTERVAL);

    set({ pollingInterval: interval });
  },

  stopPolling: () => {
    const interval = get().pollingInterval;
    if (interval) {
      clearInterval(interval);
      set({ pollingInterval: null });
    }
  },

  loadConversations: async () => {
    try {
      // Load from local database
      const { getAllConversations } = await import('../database/repositories/conversationsRepo');
      const localConversations = await getAllConversations();

      // Fetch from API
      const { getConversations } = await import('../api/conversations');
      const apiResponse = await getConversations();
      const apiConversations = apiResponse.conversations;

      // Merge conversations
      const allConversations = [...localConversations, ...apiConversations];
      const uniqueConversations = Array.from(
        new Map(allConversations.map((c) => [c.id, c])).values()
      );

      set({ conversations: uniqueConversations });
    } catch (error) {
      console.error('Error loading conversations:', error);
      throw error;
    }
  },

  startConversation: async (recipientId: string): Promise<Conversation> => {
    try {
      const { startConversation: startConversationAPI } = await import('../api/conversations');
      const { upsertConversation } = await import('../database/repositories/conversationsRepo');
      const { requireAuth } = await import('./authStore');
      const currentUser = await requireAuth();

      // Start conversation via API
      const conversation = await startConversationAPI(recipientId);

      // Store in local database
      await upsertConversation({
        id: conversation.id,
        otherUserId: conversation.participant?.id || recipientId,
        otherUsername: conversation.participant?.username || 'Unknown',
        createdAt: conversation.createdAt,
      });

      // Add to state
      get().addConversation(conversation);

      return conversation;
    } catch (error) {
      console.error('Error starting conversation:', error);
      throw error;
    }
  },

  loadContacts: async () => {
    try {
      const { getAllUsers } = await import('../api/users');
      const { requireAuth } = await import('./authStore');
      const currentUser = await requireAuth();
      const response = await getAllUsers();
      const contacts = response.users.filter((u) => u.id !== currentUser.id);
      set({ contacts });
    } catch (error) {
      console.error('Error loading contacts:', error);
      throw error;
    }
  },

  addConversation: (conversation: Conversation) => {
    const conversations = [...get().conversations, conversation];
    set({ conversations });
  },

  updateConversation: (conversationId: string, updates: Partial<Conversation>) => {
    const conversations = get().conversations.map((conv) =>
      conv.id === conversationId ? { ...conv, ...updates } : conv
    );
    set({ conversations });
  },
}));

