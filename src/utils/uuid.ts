import * as Crypto from 'expo-crypto';

/**
 * Generate a UUID v4 using expo-crypto for cryptographically secure random bytes
 */
export async function generateUUID(): Promise<string> {
  // Generate 16 random bytes (128 bits)
  const randomBytes = await Crypto.getRandomBytesAsync(16);
  
  // Set version (4) and variant bits according to RFC 4122
  randomBytes[6] = (randomBytes[6] & 0x0f) | 0x40; // Version 4
  randomBytes[8] = (randomBytes[8] & 0x3f) | 0x80; // Variant 1
  
  // Convert to hex string
  const hex = Array.from(randomBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  // Format as UUID: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Synchronous fallback UUID generator (less secure but works without async)
 * Use this only if async version causes issues
 */
export function generateUUIDsync(): string {
  const timestamp = Date.now().toString(36);
  const randomPart1 = Math.random().toString(36).substring(2, 10);
  const randomPart2 = Math.random().toString(36).substring(2, 10);
  const randomPart3 = Math.random().toString(36).substring(2, 10);
  
  return `${timestamp}-${randomPart1}-${randomPart2}-${randomPart3}`;
}