/**
 * Shared Secret Derivation
 * 
 * Derives shared secrets using X25519 key exchange
 * Supports both WebCrypto API and @noble/curves fallback
 */

import { x25519 } from '@noble/curves/ed25519';
import { base64Decode } from './utils';

/**
 * Derive a shared secret using X25519 key exchange
 * 
 * @param privateKey - Our private key (CryptoKey or base64 string)
 * @param publicKey - Recipient's public key (CryptoKey or base64 string)
 * @returns Shared secret as ArrayBuffer (32 bytes)
 */
// Type guard to check if a value is a CryptoKey
// CryptoKey may not exist in React Native, so we check for it safely
const isCryptoKey = (key: any): key is CryptoKey => {
  return typeof CryptoKey !== 'undefined' && key instanceof CryptoKey;
};

export const deriveSharedSecret = async (
  privateKey: CryptoKey | string,
  publicKey: CryptoKey | string
): Promise<ArrayBuffer> => {
  // Try WebCrypto API first if both keys are CryptoKey objects
  if (isCryptoKey(privateKey) && isCryptoKey(publicKey)) {
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle) {
        // Derive 256 bits (32 bytes) shared secret using X25519
        const sharedSecret = await crypto.subtle.deriveBits(
          {
            name: 'X25519',
            public: publicKey,
          },
          privateKey,
          256 // 256 bits = 32 bytes
        );
        return sharedSecret;
      }
    } catch (error: any) {
      // If WebCrypto fails (e.g., X25519 not supported), fall back to @noble/curves
      if (error.message.includes('X25519') || error.message.includes('not supported')) {
        // Fall through to @noble/curves implementation
      } else {
        throw error;
      }
    }
  }

  // Fallback to @noble/curves (works in React Native)
  // Extract base64 strings from CryptoKey or use directly if already strings
  let privateKeyBase64: string;
  let publicKeyBase64: string;

  if (isCryptoKey(privateKey)) {
    // If we have CryptoKey but WebCrypto failed, we need to get the raw key
    // This shouldn't happen in practice, but handle it gracefully
    throw new Error('Cannot extract raw key from CryptoKey. Please use base64 strings with @noble/curves.');
  } else {
    privateKeyBase64 = privateKey;
  }

  if (isCryptoKey(publicKey)) {
    throw new Error('Cannot extract raw key from CryptoKey. Please use base64 strings with @noble/curves.');
  } else {
    publicKeyBase64 = publicKey;
  }

  // Decode base64 to Uint8Array
  const privateKeyBytes = base64Decode(privateKeyBase64);
  const publicKeyBytes = base64Decode(publicKeyBase64);

  // Derive shared secret using @noble/curves
  const sharedSecret = x25519.getSharedSecret(privateKeyBytes, publicKeyBytes); // Uint8Array(32)

  // Convert Uint8Array to ArrayBuffer
  return sharedSecret.buffer.slice(sharedSecret.byteOffset, sharedSecret.byteOffset + sharedSecret.byteLength);
};

