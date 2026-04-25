/**
 * Key Manager
 * 
 * Unified key management: generate, store, and retrieve keys
 */

import { KeyPair } from '../types';
import { generateKeyPair, importPublicKey, importPrivateKey } from './keyGeneration';
import { storeSecure, getSecure, STORAGE_KEYS } from '../storage/secureStorage';

/**
 * Generate identity key pair and store securely
 * 
 * @returns Key pair with base64 encoded keys
 */
export const generateIdentityKeyPair = async (): Promise<KeyPair> => {
  const keyPair = await generateKeyPair();

  // Store private key securely (never transmit)
  await storeSecure(STORAGE_KEYS.PRIVATE_KEY, keyPair.privateKey);
  
  // Store public key locally for quick access
  await storeSecure(STORAGE_KEYS.PUBLIC_KEY, keyPair.publicKey);

  return keyPair;
};

/**
 * Get stored private key
 * 
 * @returns Private key as base64 string
 */
export const getPrivateKey = async (): Promise<string | null> => {
  return await getSecure(STORAGE_KEYS.PRIVATE_KEY);
};

/**
 * Get stored public key (if stored locally)
 * 
 * @returns Public key as base64 string or null
 */
export const getPublicKey = async (): Promise<string | null> => {
  return await getSecure(STORAGE_KEYS.PUBLIC_KEY);
};

/**
 * Store private key securely
 * 
 * @param privateKey - Base64 encoded private key
 */
export const storePrivateKeySecurely = async (privateKey: string): Promise<void> => {
  await storeSecure(STORAGE_KEYS.PRIVATE_KEY, privateKey);
};

/**
 * Import private key for crypto operations
 * 
 * @param privateKeyBase64 - Base64 encoded private key
 * @returns CryptoKey object
 */
export const getPrivateKeyForCrypto = async (
  privateKeyBase64: string
): Promise<CryptoKey> => {
  return await importPrivateKey(privateKeyBase64);
};

/**
 * Import public key for crypto operations
 * 
 * @param publicKeyBase64 - Base64 encoded public key
 * @returns CryptoKey object
 */
export const getPublicKeyForCrypto = async (
  publicKeyBase64: string
): Promise<CryptoKey> => {
  return await importPublicKey(publicKeyBase64);
};
