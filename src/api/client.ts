/**
 * Axios HTTP client instance with authentication interceptor
 * 
 * This module provides a configured Axios instance that:
 * - Automatically injects JWT tokens in request headers
 * - Handles token refresh
 * - Enforces HTTPS
 * - Provides error handling
 * 
 * Implementation will be added in Phase 2
 */

import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { API_CONFIG } from '../config';

/**
 * Create and configure Axios instance
 * 
 * TODO (Phase 2):
 * - Add request interceptor to inject JWT token
 * - Add response interceptor for token refresh
 * - Add error handling for 401/403 responses
 * - Implement HTTPS enforcement
 * - Add certificate pinning (Phase 10)
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: API_CONFIG.headers,
});

/**
 * Request interceptor - injects JWT token
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      console.log("➡️ REQUEST:", config.baseURL + config.url);
      const { getSecure } = await import('../storage/secureStorage');
      const { STORAGE_KEYS } = await import('../storage/secureStorage');
      const token = await getSecure(STORAGE_KEYS.JWT_TOKEN);
      console.log("TOKEN:", token);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      // Token not available, continue without auth header
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor - handles errors and certificate pinning
 */
apiClient.interceptors.response.use(
  (response) => {
    // Verify certificate pin if enabled
    if (response.config.metadata?.certificate) {
      const { verifyCertificatePin } = require('../utils/certificatePinning');
      if (!verifyCertificatePin(response.config.metadata.certificate)) {
        return Promise.reject(new Error('Certificate pin verification failed'));
      }
    }
    return response;
  },
  async (error) => {
    // Handle certificate errors (potential MITM)
    if (error.code === 'CERT_HAS_EXPIRED' || error.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE') {
      const { isPinningEnabled } = require('../utils/certificatePinning');
      if (isPinningEnabled()) {
        return Promise.reject(new Error('Certificate verification failed. Possible MITM attack.'));
      }
    }

    // Handle 401 errors - token expired or invalid
    if (error.response?.status === 401) {
      // Force logout immediately
      try {
        const { useAuthStore } = await import('../state/authStore');
        await useAuthStore.getState().forceLogout();
      } catch (e) {
        // If auth store not available, just clear token
        try {
          const { deleteSecure } = await import('../storage/secureStorage');
          const { STORAGE_KEYS } = await import('../storage/secureStorage');
          await deleteSecure(STORAGE_KEYS.JWT_TOKEN);
        } catch (cleanupError) {
          // Ignore errors during cleanup
        }
      }
    }
    return Promise.reject(error);
  }
);

