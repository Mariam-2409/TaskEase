/**
 * Certificate Pinning Utility
 * 
 * Implements certificate pinning for MITM protection
 * 
 * Note: In managed Expo, full certificate pinning requires custom implementation
 * or ejecting to bare workflow. This provides a basic structure.
 */

import { CERTIFICATE_PINNING_ENABLED } from '../config';

/**
 * Expected certificate pin (SHA-256 fingerprint)
 * 
 * In production, this should be your server's certificate fingerprint
 * Get it using: openssl s_client -connect your-domain.com:443 -showcerts | openssl x509 -fingerprint -sha256 -noout
 */
const EXPECTED_CERTIFICATE_PIN = process.env.EXPO_PUBLIC_CERT_PIN || '';

/**
 * Verify certificate pin
 * 
 * @param certificate - Certificate data (implementation depends on platform)
 * @returns true if certificate matches pin, false otherwise
 */
export const verifyCertificatePin = (certificate: any): boolean => {
  if (!CERTIFICATE_PINNING_ENABLED) {
    // In dev mode, pinning is disabled
    return true;
  }

  if (!EXPECTED_CERTIFICATE_PIN) {
    console.warn('Certificate pin not configured. Pinning disabled.');
    return true;
  }

  // TODO: Implement actual certificate pin verification
  // This requires platform-specific implementation:
  // - iOS: Use NSURLSession with SSL pinning
  // - Android: Use OkHttp with CertificatePinner
  // - For managed Expo: May need to use a library or eject
  
  // For now, return true (no pinning in managed Expo without additional setup)
  return true;
};

/**
 * Check if certificate pinning is enabled
 */
export const isPinningEnabled = (): boolean => {
  return CERTIFICATE_PINNING_ENABLED && !!EXPECTED_CERTIFICATE_PIN;
};
