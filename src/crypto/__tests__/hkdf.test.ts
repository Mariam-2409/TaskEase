/**
 * HKDF Tests
 * 
 * Tests for HKDF-SHA256 key derivation
 */

import { deriveKey } from '../hkdf';
import { deriveSharedSecret } from '../sharedSecret';
import { generateKeyPair, importPrivateKey, importPublicKey } from '../keyGeneration';

describe('HKDF Module', () => {
  let sharedSecret: ArrayBuffer;

  beforeAll(async () => {
    // Generate test keys and shared secret
    const keyPair1 = await generateKeyPair();
    const keyPair2 = await generateKeyPair();

    const privateKey1 = await importPrivateKey(keyPair1.privateKey);
    const publicKey2 = await importPublicKey(keyPair2.publicKey);

    sharedSecret = await deriveSharedSecret(privateKey1, publicKey2);
  });

  describe('deriveKey', () => {
    it('should derive a key from shared secret', async () => {
      const key = await deriveKey(sharedSecret, 'test-salt', 'test-info');

      expect(key).toBeInstanceOf(CryptoKey);
      expect(key.algorithm.name).toBe('AES-GCM');
    });

    it('should derive different keys with different salts', async () => {
      const key1 = await deriveKey(sharedSecret, 'salt1', 'test-info');
      const key2 = await deriveKey(sharedSecret, 'salt2', 'test-info');

      // Keys should be different
      const key1Raw = await crypto.subtle.exportKey('raw', key1);
      const key2Raw = await crypto.subtle.exportKey('raw', key2);

      expect(new Uint8Array(key1Raw)).not.toEqual(new Uint8Array(key2Raw));
    });

    it('should derive different keys with different info', async () => {
      const key1 = await deriveKey(sharedSecret, 'test-salt', 'info1');
      const key2 = await deriveKey(sharedSecret, 'test-salt', 'info2');

      const key1Raw = await crypto.subtle.exportKey('raw', key1);
      const key2Raw = await crypto.subtle.exportKey('raw', key2);

      expect(new Uint8Array(key1Raw)).not.toEqual(new Uint8Array(key2Raw));
    });

    it('should derive same key with same parameters', async () => {
      const key1 = await deriveKey(sharedSecret, 'test-salt', 'test-info');
      const key2 = await deriveKey(sharedSecret, 'test-salt', 'test-info');

      const key1Raw = await crypto.subtle.exportKey('raw', key1);
      const key2Raw = await crypto.subtle.exportKey('raw', key2);

      expect(new Uint8Array(key1Raw)).toEqual(new Uint8Array(key2Raw));
    });

    it('should derive 256-bit key by default', async () => {
      const key = await deriveKey(sharedSecret, 'test-salt', 'test-info');
      const keyRaw = await crypto.subtle.exportKey('raw', key);

      expect(keyRaw.byteLength).toBe(32); // 256 bits = 32 bytes
    });
  });
});
