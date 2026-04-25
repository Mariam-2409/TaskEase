/**
 * Main Application Navigation Stack
 * 
 * Handles navigation for authenticated users (Contacts, Chat, Settings screens)
 * 
 * Implementation will be added in Phase 2
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TouchableOpacity, Text } from 'react-native';
import ContactsScreen from '../screens/ContactsScreen';
import ChatScreen from '../screens/ChatScreen';
import SettingsScreen from '../screens/SettingsScreen';

export type AppStackParamList = {
  Contacts: undefined;
  Chat: { conversationId: string; participantId: string };
  Settings: undefined;
};

const Stack = createNativeStackNavigator<AppStackParamList>();

/**
 * Main app stack navigator
 * 
 * TODO (Phase 2): Implement navigation
 * - Configure stack navigator for Contacts and Chat
 * - Add tab navigator if needed
 * - Handle deep linking
 */
export const AppStack: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="Contacts"
      screenOptions={{
        headerShown: true,
      }}
    >
      <Stack.Screen
        name="Contacts"
        component={ContactsScreen}
        options={({ navigation }) => ({
          title: 'Contacts',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => navigation.navigate('Settings')}
              style={{ marginRight: 15, padding: 5 }}
            >
              <Text style={{ fontSize: 20 }}>⚙️</Text>
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({ route }) => {
          // Get participant name from conversations or use ID
          const { useChatStore } = require('../state/chatStore');
          const conversations = useChatStore.getState().conversations;
          const conversation = conversations.find((c) => c.id === route.params?.conversationId);
          const participantName = conversation?.participant?.username || route.params?.participantId || 'Chat';
          return { title: participantName };
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={({ navigation }) => ({
          title: 'Settings',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{ marginLeft: 15, padding: 5 }}
            >
              <Text style={{ fontSize: 16, color: '#007AFF' }}>Back</Text>
            </TouchableOpacity>
          ),
        })}
      />
    </Stack.Navigator>
  );
};

