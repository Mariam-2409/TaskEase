/**
 * Secure Storage Utilities
 * 
 * Wrapper for secure storage operations using expo-secure-store
 * Stores sensitive data like private keys and JWT tokens
 */

import * as SecureStore from 'expo-secure-store';

/**
 * Store a value securely
 * 
 * @param key - Storage key
 * @param value - Value to store
 */
export const storeSecure = async (key: string, value: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (error) {
    console.error('Error storing secure value:', error);
    throw new Error('Failed to store secure value');
  }
};

/**
 * Retrieve a value from secure storage
 * 
 * @param key - Storage key
 * @returns Stored value or null if not found
 */
export const getSecure = async (key: string): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.error('Error retrieving secure value:', error);
    return null;
  }
};

/**
 * Delete a value from secure storage
 * 
 * @param key - Storage key
 */
export const deleteSecure = async (key: string): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    console.error('Error deleting secure value:', error);
    // Don't throw - deletion is best effort
  }
};

/**
 * Storage keys constants
 */
export const STORAGE_KEYS = {
  JWT_TOKEN: 'jwt_token',
  PRIVATE_KEY: 'private_key',
  PUBLIC_KEY: 'public_key',
} as const;

