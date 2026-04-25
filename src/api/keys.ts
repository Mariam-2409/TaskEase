/**
 * Key exchange API functions
 * 
 * Handles uploading and retrieving public keys for key exchange
 */

import { apiClient } from './client';
import { PublicKeyResponse } from '../types';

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
 * Upload user's public key to the server
 * 
 * @param publicKeyBase64 - Base64 encoded X25519 public key
 * @param keyVersion - Optional key version
 * @returns Public key information
 */
export const uploadPublicKey = async (
  publicKeyBase64: string,
  keyVersion?: number
): Promise<{ userId: string; publicKey: string; keyVersion: number; createdAt: string }> => {
  const response = await apiClient.post<
    ApiResponse<{ userId: string; publicKey: string; keyVersion: number; createdAt: string }>
  >('/keys/upload', {
    publicKeyBase64,
    keyVersion,
  });

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to upload public key');
  }

  return response.data.data;
};

/**
 * Get user's public key
 * 
 * @param userId - ID of the user
 * @returns Public key and creation timestamp
 */
export const getUserPublicKey = async (userId: string): Promise<PublicKeyResponse> => {
  const response = await apiClient.get<ApiResponse<PublicKeyResponse>>(`/keys/${userId}`);

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to fetch public key');
  }

  return response.data.data;
};

