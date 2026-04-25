// /**
//  * HKDF (HMAC-based Key Derivation Function) Implementation
//  * 
//  * Derives encryption keys from shared secrets using HKDF-SHA256
//  * Supports both WebCrypto API and @noble/hashes fallback
//  */

import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha256';
import { stringToBuffer } from './utils';

export const deriveKey = async (
  sharedSecret: ArrayBuffer,
  salt: ArrayBuffer | string,
  info: ArrayBuffer | string,
  length: number = 256
): Promise<Uint8Array> => {
  const saltBuffer = typeof salt === 'string' ? stringToBuffer(salt) : salt;
  const infoBuffer = typeof info === 'string' ? stringToBuffer(info) : info;

  const sharedSecretBytes = new Uint8Array(sharedSecret);
  const saltBytes = saltBuffer instanceof ArrayBuffer ? new Uint8Array(saltBuffer) : saltBuffer;
  const infoBytes = infoBuffer instanceof ArrayBuffer ? new Uint8Array(infoBuffer) : infoBuffer;

  const lengthInBytes = length / 8;

  const derivedKey = hkdf(
    sha256,
    sharedSecretBytes,
    saltBytes,
    infoBytes,
    lengthInBytes
  );

  return derivedKey;
};