/**
 * Contacts Screen
 * 
 * Displays list of all users/contacts
 * 
 * Implementation will be added in Phase 2
 */

import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppStackParamList } from '../navigation/AppStack';
import { useChatStore } from '../state/chatStore';
import { User } from '../types';

type ContactsScreenNavigationProp = NativeStackNavigationProp<AppStackParamList, 'Contacts'>;

/**
 * Contacts screen component
 * 
 * TODO (Phase 2): Implement UI and contact loading
 * - Load contacts on mount
 * - Display contact list
 * - Handle contact selection (navigate to chat)
 * - Show last message preview
 * - Add search functionality
 * - Add pull-to-refresh
 */
export default function ContactsScreen() {
  const navigation = useNavigation<ContactsScreenNavigationProp>();
  const contacts = useChatStore((state) => state.contacts);
  const conversations = useChatStore((state) => state.conversations);
  const loadContacts = useChatStore((state) => state.loadContacts);
  const loadConversations = useChatStore((state) => state.loadConversations);

  const [isLoading, setIsLoading] = useState(false);
  const startConversation = useChatStore((state) => state.startConversation);

  useEffect(() => {
    loadContacts();
    loadConversations();
  }, [loadContacts, loadConversations]);

  const handleContactPress = async (contact: User) => {
    try {
      setIsLoading(true);
      // Start or get existing conversation
      const conversation = await startConversation(contact.id);
      
      // Navigate to chat
      navigation.navigate('Chat', {
        conversationId: conversation.id,
        participantId: contact.id,
      });
    } catch (error: any) {
      console.error('Error starting conversation:', error);
      // You could show an error toast here
    } finally {
      setIsLoading(false);
    }
  };

  const renderContact = ({ item }: { item: User }) => {
    // Check if there's an existing conversation
    const existingConversation = conversations.find(
      (conv) => conv.participant?.id === item.id
    );

    return (
      <TouchableOpacity
        style={styles.contactItem}
        onPress={() => handleContactPress(item)}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.username[0].toUpperCase()}</Text>
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{item.username}</Text>
          {existingConversation && (
            <Text style={styles.lastMessage}>
              {existingConversation.lastMessage?.plaintext || 'Tap to start conversation'}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" />
        </View>
      )}
      <FlatList
        data={contacts}
        renderItem={renderContact}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={loadContacts}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No contacts available</Text>
          </View>
        }
        ListHeaderComponent={
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsButtonText}>⚙️ Settings</Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contactItem: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  contactInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  contactName: {
    fontSize: 16,
    fontWeight: '500',
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  settingsButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    margin: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  settingsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

