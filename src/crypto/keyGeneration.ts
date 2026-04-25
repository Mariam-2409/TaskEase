/**
 * X25519 Key Pair Generation
 * 
 * Generates X25519 key pairs for E2E encryption
 * 
 * Note: React Native doesn't support X25519 in WebCrypto API.
 * This implementation uses the global crypto object which should be
 * polyfilled with react-native-get-random-values and a crypto library.
 */

import 'react-native-get-random-values';
import { KeyPair } from '../types';
import { base64Encode, base64Decode } from './utils';
import { x25519 } from '@noble/curves/ed25519';

// For React Native, we need to use a crypto library that supports X25519
// This implementation tries WebCrypto first, then falls back to @noble/curves

/**
 * Generate a new X25519 key pair
 * 
 * @returns Key pair with base64 encoded public and private keys
 */
export const generateKeyPair = async (): Promise<KeyPair> => {
  try {
    // Try WebCrypto API first (may not be available in all React Native environments)
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      try {
        const keyPair = await crypto.subtle.generateKey(
          {
            name: 'X25519',
          },
          true, // extractable
          ['deriveKey', 'deriveBits']
        );

        // Export as raw format (32 bytes) to match @noble/curves format
        const publicKeyBuffer = await crypto.subtle.exportKey('raw', keyPair.publicKey);
        const privateKeyBuffer = await crypto.subtle.exportKey('raw', keyPair.privateKey);

        return {
          publicKey: base64Encode(publicKeyBuffer),
          privateKey: base64Encode(privateKeyBuffer),
        };
      } catch (webCryptoError: any) {
        // If WebCrypto fails (e.g., X25519 not supported), fall back to @noble/curves
        if (webCryptoError.message.includes('X25519') || webCryptoError.message.includes('not supported')) {
          // Fall through to @noble/curves implementation
        } else {
          throw webCryptoError;
        }
      }
    }
    
    // Fallback to @noble/curves (works in React Native)
    const keyPair = x25519.keygen(); // Returns { secretKey: Uint8Array(32), publicKey: Uint8Array(32) }
    
    return {
      publicKey: base64Encode(keyPair.publicKey),
      privateKey: base64Encode(keyPair.secretKey),
    };
  } catch (error: any) {
    throw new Error(`Failed to generate key pair: ${error.message}`);
  }
};

/**
 * Import a public key from base64 string
 * 
 * @param publicKeyBase64 - Base64 encoded public key (raw 32 bytes)
 * @returns CryptoKey object for use in WebCrypto operations
 */
export const importPublicKey = async (publicKeyBase64: string): Promise<CryptoKey> => {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      // X25519 public keys are 32 bytes raw
      const keyData = base64Decode(publicKeyBase64);

      // For X25519, we need to import as raw key
      return await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'X25519' },
        true,
        ['deriveKey', 'deriveBits']
      );
    } else {
      throw new Error('WebCrypto API not available');
    }
  } catch (error: any) {
    throw new Error(`Failed to import public key: ${error.message}`);
  }
};

/**
 * Import a private key from base64 string
 * 
 * @param privateKeyBase64 - Base64 encoded private key (raw 32 bytes)
 * @returns CryptoKey object for use in WebCrypto operations
 */
export const importPrivateKey = async (privateKeyBase64: string): Promise<CryptoKey> => {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      // X25519 private keys are 32 bytes raw
      const keyData = base64Decode(privateKeyBase64);

      return await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'X25519' },
        true,
        ['deriveKey', 'deriveBits']
      );
    } else {
      throw new Error('WebCrypto API not available');
    }
  } catch (error: any) {
    throw new Error(`Failed to import private key: ${error.message}`);
  }
};

