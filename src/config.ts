/**
 * Application Configuration
 * 
 * Centralized configuration for API endpoints and app settings
 */

/**
 * API Base URL
 * 
 * In development, use http://localhost for emulator/dev
 * In production, use HTTPS endpoint
 */
export const API_BASE_URL = 
  process.env.EXPO_PUBLIC_API_URL || 
  (__DEV__ ? 'http://172.20.10.5:3001' : 'https://api.example.com');

/**
 * API Configuration
 */
export const API_CONFIG = {
  baseURL: `${API_BASE_URL}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
} as const;

/**
 * Certificate Pinning Configuration
 * 
 * In production, pinning is enabled by default
 * In development, can be disabled for testing
 */
export const CERTIFICATE_PINNING_ENABLED = !__DEV__;

/**
 * Polling Configuration
 */
export const MESSAGE_POLLING_INTERVAL = 5000; // 5 seconds
