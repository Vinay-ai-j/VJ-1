// lib/license.js - 100% Free & Unlimited License Module
// All features in UIExtract AI are completely free and unlocked.
// Monetization is supported exclusively via voluntary Buy Me a Coffee donations.

export const LICENSE_STORAGE_KEY = 'ui_extract_pro_license';

/**
 * Returns the current license status.
 * All users have full, unrestricted access to all features (100% Free & Unlimited).
 */
export async function getProStatus() {
  return {
    isPro: true,
    status: 'free_unlimited',
    message: '100% Free & Unlimited',
    key: null,
    daysRemaining: 9999
  };
}

/**
 * Legacy license activation stub.
 * All features are already 100% free and unlocked.
 */
export async function activateLicenseKey(key) {
  return {
    success: true,
    message: 'All features are 100% free and unlocked! No license key required.',
    license: {
      status: 'free_unlimited',
      plan: '100% Free & Unlimited'
    }
  };
}

/**
 * Legacy license deactivation stub.
 */
export async function deactivateLicense() {
  return {
    success: true,
    message: 'All features remain 100% free and unlocked!'
  };
}
