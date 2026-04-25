/**
 * Authentication Navigation Stack
 * 
 * Handles navigation for unauthenticated users (Login, Register screens)
 * 
 * Implementation will be added in Phase 2
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

/**
 * Authentication stack navigator
 * 
 * TODO (Phase 2): Implement navigation
 * - Configure stack navigator
 * - Add Login and Register screens
 * - Handle navigation after successful auth
 */
export const AuthStack: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
};

