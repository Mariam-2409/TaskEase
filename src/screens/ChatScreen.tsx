/**
 * Chat Screen
 * 
 * Displays conversation and message input
 * 
 * Implementation will be added in Phase 2
 */

import { RouteProp, useRoute } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { AppStackParamList } from '../navigation/AppStack';
import { useAuthStore } from '../state/authStore';
import { useChatStore } from '../state/chatStore';
import { Message, MessageStatus } from '../types';

type ChatScreenRouteProp = RouteProp<AppStackParamList, 'Chat'>;

/**
 * Chat screen component
 * 
 * TODO (Phase 2): Implement UI and messaging logic
 * - Load messages for conversation
 * - Display encrypted messages (decrypt on display)
 * - Handle message sending (encrypt before sending)
 * - Real-time message updates (polling or WebSocket)
 * - Message status indicators
 * - Input field and send button
 * - Scroll to bottom on new messages
 */
export default function ChatScreen() {
  const route = useRoute<ChatScreenRouteProp>();
  const { conversationId, participantId } = route.params;
  const [messageText, setMessageText] = useState('');
  const [showEncryptionDialog, setShowEncryptionDialog] = useState(false);
  const [hasShownDialog, setHasShownDialog] = useState(false);
  
  const messages = useChatStore((state) => state.messages[conversationId] || []);
  const currentUser = useAuthStore((state) => state.currentUser);
  const loadMessages = useChatStore((state) => state.loadMessages);
  const addMessage = useChatStore((state) => state.addMessage);

  const [isSending, setIsSending] = useState(false);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const isLoadingMessages = useChatStore((state) => state.isLoadingMessages);

  useEffect(() => {
    loadMessages(conversationId);

    // Show encryption dialog when screen loads (only once)
    if (!hasShownDialog) {
      setShowEncryptionDialog(true);
      setHasShownDialog(true);
    }

    // Cleanup polling on unmount
    return () => {
      const { useChatStore } = require('../state/chatStore');
      useChatStore.getState().stopPolling();
    };
  }, [conversationId, loadMessages]);

  const handleSend = async () => {
    if (!messageText.trim() || isSending) return;

    try {
      setIsSending(true);
      await sendMessage(conversationId, participantId, messageText.trim());
      setMessageText('');
    } catch (error: any) {
      console.error('Error sending message:', error);
      // You could show an error toast here
    } finally {
      setIsSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwnMessage = item.senderId === currentUser?.id;
    
    return (
      <View
        style={[
          styles.messageContainer,
          isOwnMessage ? styles.ownMessage : styles.otherMessage,
        ]}
      >
        <Text style={[styles.messageText, isOwnMessage && styles.ownMessageText]}>
          {item.plaintext || '[Encrypted]'}
        </Text>
        <View style={styles.messageFooter}>
          <Text style={[styles.messageTime, isOwnMessage && styles.ownMessageTime]}>
            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {isOwnMessage && (
            <Text style={styles.messageStatus}>
              {item.status === MessageStatus.READ ? '✓✓' : item.status === MessageStatus.DELIVERED ? '✓' : ''}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>

    {/* Encryption Info Dialog */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showEncryptionDialog}
        onRequestClose={() => setShowEncryptionDialog(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🔒 End-to-End Encrypted</Text>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalText}>
                Your personal messages are secured with end-to-end encryption.
              </Text>
              <Text style={styles.modalSubtext}>
                • Messages are encrypted on your device{'\n'}
                • Only you and the recipient can read them{'\n'}
                • No one else, not even us, can access your messages{'\n'}
                • Each conversation has its own unique encryption key
              </Text>
            </View>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowEncryptionDialog(false)}
            >
              <Text style={styles.modalButtonText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Encryption Label Header */}
      <View style={styles.encryptionHeader}>
        <Text style={styles.encryptionIcon}>🔒</Text>
        <Text style={styles.encryptionText}>Messages are end-to-end encrypted</Text>
        <TouchableOpacity 
          onPress={() => setShowEncryptionDialog(true)}
          style={styles.infoButton}
        >
          <Text style={styles.infoButtonText}>ⓘ</Text>
        </TouchableOpacity>
      </View>

      {isLoadingMessages && messages.length === 0 && (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      )}
      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        inverted
        ListEmptyComponent={
          !isLoadingMessages ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No messages yet. Start the conversation!</Text>
            </View>
          ) : null
        }
      />
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={messageText}
          onChangeText={setMessageText}
          placeholder="Type a message..."
          multiline
          editable={!isSending}
        />
        <TouchableOpacity
          style={[styles.sendButton, (isSending || !messageText.trim()) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={isSending || !messageText.trim()}
        >
          <Text style={styles.sendButtonText}>{isSending ? 'Sending...' : 'Send'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  encryptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f0f7f0',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    gap: 8,
  },
  encryptionIcon: {
    fontSize: 14,
  },
  encryptionText: {
    fontSize: 13,
    color: '#2e7d32',
    fontWeight: '500',
  },
  infoButton: {
    paddingHorizontal: 4,
  },
  infoButtonText: {
    fontSize: 14,
    color: '#2e7d32',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 20,
    width: '90%',
    maxWidth: 400,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000',
  },
  modalBody: {
    padding: 20,
  },
  modalText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
    lineHeight: 22,
  },
  modalSubtext: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  modalButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  messageContainer: {
    padding: 10,
    marginVertical: 5,
    marginHorizontal: 10,
    borderRadius: 10,
    maxWidth: '80%',
  },
  ownMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5E5EA',
  },
  messageText: {
    color: '#000',
    fontSize: 16,
  },
  ownMessageText: {
    color: '#fff',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    gap: 5,
  },
  messageTime: {
    fontSize: 12,
    color: '#666',
  },
  ownMessageTime: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  messageStatus: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    justifyContent: 'center',
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    color: '#666',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
});

