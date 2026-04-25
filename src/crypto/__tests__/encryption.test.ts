/**
 * Encryption Tests
 * 
 * Tests for AES-256-GCM encryption/decryption
 */

import { encrypt, decrypt } from '../encryption';
import { deriveKey } from '../hkdf';
import { deriveSharedSecret } from '../sharedSecret';
import { generateKeyPair, importPrivateKey, importPublicKey } from '../keyGeneration';

describe('Encryption Module', () => {
  let aesKey: CryptoKey;
  const testMessage = 'Hello, this is a test message for E2EE!';

  beforeAll(async () => {
    // Generate test keys and derive AES key
    const keyPair1 = await generateKeyPair();
    const keyPair2 = await generateKeyPair();

    const privateKey1 = await importPrivateKey(keyPair1.privateKey);
    const publicKey2 = await importPublicKey(keyPair2.publicKey);

    const sharedSecret = await deriveSharedSecret(privateKey1, publicKey2);
    aesKey = await deriveKey(sharedSecret, 'test-conversation-id', 'msg-key-v1');
  });

  describe('encrypt', () => {
    it('should encrypt a message', async () => {
      const result = await encrypt(testMessage, aesKey);

      expect(result).toHaveProperty('ciphertext');
      expect(result).toHaveProperty('iv');
      expect(result.ciphertext).not.toBe(testMessage);
      expect(result.iv).toBeTruthy();
    });

    it('should generate unique IVs for each encryption', async () => {
      const result1 = await encrypt(testMessage, aesKey);
      const result2 = await encrypt(testMessage, aesKey);

      expect(result1.iv).not.toBe(result2.iv);
      expect(result1.ciphertext).not.toBe(result2.ciphertext);
    });
  });

  describe('decrypt', () => {
    it('should decrypt an encrypted message', async () => {
      const { ciphertext, iv } = await encrypt(testMessage, aesKey);
      const decrypted = await decrypt(ciphertext, aesKey, iv);

      expect(decrypted).toBe(testMessage);
    });

    it('should fail to decrypt with wrong key', async () => {
      // Generate different key
      const keyPair1 = await generateKeyPair();
      const keyPair2 = await generateKeyPair();
      const privateKey1 = await importPrivateKey(keyPair1.privateKey);
      const publicKey2 = await importPublicKey(keyPair2.publicKey);
      const sharedSecret = await deriveSharedSecret(privateKey1, publicKey2);
      const wrongKey = await deriveKey(sharedSecret, 'different-conversation', 'msg-key-v1');

      const { ciphertext, iv } = await encrypt(testMessage, aesKey);

      await expect(decrypt(ciphertext, wrongKey, iv)).rejects.toThrow();
    });

    it('should fail to decrypt with wrong IV', async () => {
      const { ciphertext, iv } = await encrypt(testMessage, aesKey);
      const wrongIv = 'dGVzdGl2MTIzNDU2Nzg5MA=='; // Different IV

      await expect(decrypt(ciphertext, aesKey, wrongIv)).rejects.toThrow();
    });
  });

  describe('encrypt/decrypt roundtrip', () => {
    it('should successfully encrypt and decrypt various messages', async () => {
      const messages = [
        'Short',
        'This is a longer message with multiple words and punctuation!',
        'Special chars: !@#$%^&*()',
        'Unicode: 🚀 🔒 💬',
        'Numbers: 1234567890',
      ];

      for (const message of messages) {
        const { ciphertext, iv } = await encrypt(message, aesKey);
        const decrypted = await decrypt(ciphertext, aesKey, iv);
        expect(decrypted).toBe(message);
      }
    });
  });
});
