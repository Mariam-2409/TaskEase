// /**
//  * AES-256-GCM Encryption/Decryption
//  * 
//  * Handles encryption and decryption of messages using AES-256-GCM
//  */

import { gcm } from '@noble/ciphers/aes';
import { base64Decode, base64Encode } from './utils';

const IV_LENGTH = 12;

/**
 * Encrypt using AES-256-GCM (noble implementation)
 */
export const encrypt = async (
  plaintext: string,
  key: Uint8Array,
  iv?: Uint8Array
): Promise<{ ciphertext: string; iv: string }> => {
  const ivBytes = iv || crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const keyBytes = key instanceof Uint8Array ? key : new Uint8Array(key as any);

  const cipher = gcm(keyBytes, ivBytes);

  const plaintextBytes = new TextEncoder().encode(plaintext);
  const ciphertextBytes = cipher.encrypt(plaintextBytes);

  return {
    ciphertext: base64Encode(ciphertextBytes),
    iv: base64Encode(ivBytes),
  };
};

/**
 * Decrypt using AES-256-GCM (noble implementation)
 */
export const decrypt = async (
  ciphertext: string,
  key: Uint8Array,
  iv: string
): Promise<string> => {
  const ciphertextBytes = base64Decode(ciphertext);
  const ivBytes = base64Decode(iv);
  const keyBytes = key instanceof Uint8Array ? key : new Uint8Array(key as any);

  const cipher = gcm(keyBytes, ivBytes);

  const plaintextBytes = cipher.decrypt(ciphertextBytes);

  return new TextDecoder().decode(plaintextBytes);
};