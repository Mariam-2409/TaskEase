/**
 * Key Management State Store (Zustand)
 * 
 * Manages cryptographic keys, shared secrets, and key exchange
 * 
 * Implementation will be added in Phase 2
 */

import { create } from 'zustand';
import { KeyPair } from '../types';

interface KeyState {
  identityKeyPair: KeyPair | null;
  recipientPublicKeys: Record<string, string>; // keyed by userId
  sharedSecrets: Record<string, CryptoKey>; // keyed by conversationId
  generateKeyPair: () => Promise<void>;
  fetchRecipientKey: (userId: string) => Promise<string>;
  deriveSharedSecret: (userId: string, conversationId: string) => Promise<CryptoKey>;
  setIdentityKeyPair: (keyPair: KeyPair) => void;
  setRecipientPublicKey: (userId: string, publicKey: string) => void;
  bootstrap: () => Promise<void>; // Load keys from secure storage
  ensureKeysExist: () => Promise<void>; // Ensure keys exist, generate if needed
}

/**
 * Key store using Zustand
 * 
 * TODO (Phase 2): Implement actual key management
 * - Generate X25519 key pair on registration
 * - Store private key in secure storage
 * - Fetch and cache recipient public keys
 * - Derive shared secrets per conversation
 * - Cache shared secrets in memory
 */
export const useKeyStore = create<KeyState>((set, get) => ({
  identityKeyPair: null,
  recipientPublicKeys: {},
  sharedSecrets: {},

  generateKeyPair: async () => {
    const { generateIdentityKeyPair } = await import('../crypto/keyManager');
    const keyPair = await generateIdentityKeyPair();
    set({ identityKeyPair: keyPair });
  },

  fetchRecipientKey: async (userId: string): Promise<string> => {
    // Check cache first
    const cached = get().recipientPublicKeys[userId];
    if (cached) return cached;

    // Fetch from API
    const { getUserPublicKey } = await import('../api/keys');
    const response = await getUserPublicKey(userId);

    // Cache it
    set({
      recipientPublicKeys: {
        ...get().recipientPublicKeys,
        [userId]: response.publicKey,
      },
    });

    return response.publicKey;
  },

  deriveSharedSecret: async (
    userId: string,
    conversationId: string
  ): Promise<CryptoKey> => {
    // Check cache first
    const cached = get().sharedSecrets[conversationId];
    if (cached) return cached;

    // Get identity key pair
    let identityKeyPair = get().identityKeyPair;
    if (!identityKeyPair) {
      // Try to load from secure storage
      const { getPrivateKey, getPublicKey } = await import('../crypto/keyManager');
      const privateKeyBase64 = await getPrivateKey();
      const publicKeyBase64 = await getPublicKey();
      
      if (!privateKeyBase64) {
        throw new Error('Identity key pair not found. Please generate keys first.');
      }
      
      // If we have private key but not public, we need to get it from server
      if (!publicKeyBase64) {
        // Try to get from server (user's own key)
        const { requireAuth } = await import('./authStore');
        try {
          const currentUser = await requireAuth();
          const { getUserPublicKey } = await import('../api/keys');
          const response = await getUserPublicKey(currentUser.id);
          identityKeyPair = {
            privateKey: privateKeyBase64,
            publicKey: response.publicKey,
          };
          set({ identityKeyPair });
          // Store public key locally for future use
          const { storeSecure, STORAGE_KEYS } = await import('../storage/secureStorage');
          await storeSecure(STORAGE_KEYS.PUBLIC_KEY, response.publicKey);
        } catch (error) {
          throw new Error('Could not retrieve public key. Please regenerate keys.');
        }
      } else {
        identityKeyPair = {
          privateKey: privateKeyBase64,
          publicKey: publicKeyBase64,
        };
        set({ identityKeyPair });
      }
    }

    const recipientPublicKey = await get().fetchRecipientKey(userId);

    // Derive shared secret and AES key
    const { getPrivateKeyForCrypto, getPublicKeyForCrypto } = await import('../crypto/keyManager');
    const { deriveSharedSecret: deriveSharedSecretCrypto } = await import('../crypto/sharedSecret');
    const { deriveKey } = await import('../crypto/hkdf');

    // Try to get CryptoKey objects (for WebCrypto), fall back to base64 strings (for @noble/curves)
    let privateKey: CryptoKey | string;
    let publicKey: CryptoKey | string;
    
    try {
      privateKey = await getPrivateKeyForCrypto(identityKeyPair.privateKey);
      publicKey = await getPublicKeyForCrypto(recipientPublicKey);
    } catch (error: any) {
      // If WebCrypto doesn't support X25519, use base64 strings directly
      // deriveSharedSecret will handle @noble/curves fallback
      if (error.message.includes('X25519') || error.message.includes('not supported') || error.message.includes('not available')) {
        privateKey = identityKeyPair.privateKey;
        publicKey = recipientPublicKey;
      } else {
        throw error;
      }
    }

    const sharedSecret = await deriveSharedSecretCrypto(privateKey, publicKey);
    // Use HKDF with conversationId as salt and "msg-key-v1" as info
    const aesKey = await deriveKey(sharedSecret, conversationId, 'msg-key-v1');

    // Cache it
    set({
      sharedSecrets: {
        ...get().sharedSecrets,
        [conversationId]: aesKey,
      },
    });

    return aesKey;
  },

  setIdentityKeyPair: (keyPair: KeyPair) => {
    set({ identityKeyPair: keyPair });
  },

  setRecipientPublicKey: (userId: string, publicKey: string) => {
    set({
      recipientPublicKeys: {
        ...get().recipientPublicKeys,
        [userId]: publicKey,
      },
    });
  },

  bootstrap: async () => {
    try {
      // Try to load keys from secure storage
      const { getPrivateKey, getPublicKey } = await import('../crypto/keyManager');
      const privateKeyBase64 = await getPrivateKey();
      const publicKeyBase64 = await getPublicKey();

      if (privateKeyBase64) {
        // If we have private key but not public, try to get from server
        if (!publicKeyBase64) {
          const { requireAuth } = await import('./authStore');
          try {
            const currentUser = await requireAuth();
            const { getUserPublicKey } = await import('../api/keys');
            const response = await getUserPublicKey(currentUser.id);
            set({
              identityKeyPair: {
                privateKey: privateKeyBase64,
                publicKey: response.publicKey,
              },
            });
            // Also store public key locally for future use
            const { storeSecure, STORAGE_KEYS } = await import('../storage/secureStorage');
            await storeSecure(STORAGE_KEYS.PUBLIC_KEY, response.publicKey);
          } catch (error) {
            console.warn('Could not fetch public key from server during bootstrap:', error);
            // Continue without public key - will be fetched when needed
          }
        } else {
          // Both keys available
          set({
            identityKeyPair: {
              privateKey: privateKeyBase64,
              publicKey: publicKeyBase64,
            },
          });
        }
      }
    } catch (error) {
      console.error('Error bootstrapping keys:', error);
    }
  },

  ensureKeysExist: async () => {
    // Check if keys exist
    let identityKeyPair = get().identityKeyPair;
    
    if (!identityKeyPair) {
      // Try to load from storage
      const { getPrivateKey } = await import('../crypto/keyManager');
      const privateKeyBase64 = await getPrivateKey();
      
      if (!privateKeyBase64) {
        // No keys exist - generate them
        console.log('No keys found. Generating new key pair...');
        await get().generateKeyPair();
        
        // Upload public key to server
        const newKeyPair = get().identityKeyPair;
        if (newKeyPair) {
          try {
            const { uploadPublicKey } = await import('../api/keys');
            await uploadPublicKey(newKeyPair.publicKey, 1);
            console.log('Public key uploaded to server');
          } catch (error) {
            console.error('Failed to upload public key:', error);
            // Continue anyway - key is generated locally
          }
        }
      } else {
        // Private key exists but not loaded in state - load it
        await get().bootstrap();
      }
    }
  },
}));

