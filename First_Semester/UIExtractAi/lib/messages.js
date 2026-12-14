// lib/messages.js - Central message protocol and storage keys
export const MessageType = {
  // Page scanning
  SCAN_PAGE: 'SCAN_PAGE',
  SCAN_RESULT: 'SCAN_RESULT',
  SCAN_ERROR: 'SCAN_ERROR',

  // Interactive element picker / Inspector
  PICK_START: 'PICK_START',
  PICK_STOP: 'PICK_STOP',
  PICK_STATUS: 'PICK_STATUS',
  PICK_HOVER: 'PICK_HOVER',
  PICK_RESULT: 'PICK_RESULT',
  PICK_CANCEL: 'PICK_CANCEL',

  // Screenshot & Full Page Capture
  CAPTURE_SCREENSHOT: 'CAPTURE_SCREENSHOT',
  CAPTURE_FULL_PAGE: 'CAPTURE_FULL_PAGE',
  CAPTURE_STRIP: 'CAPTURE_STRIP',

  // Navigation and Side Panel
  PAGE_NAVIGATED: 'PAGE_NAVIGATED',
  OPEN_SIDEPANEL: 'OPEN_SIDEPANEL',
  DOWNLOAD_FILE: 'DOWNLOAD_FILE',

  // Snap Library
  SAVE_SNAP: 'SAVE_SNAP',
  GET_LIBRARY: 'GET_LIBRARY',
  DELETE_SNAP: 'DELETE_SNAP',
  CLEAR_LIBRARY: 'CLEAR_LIBRARY'
};

export const DEFAULT_DONATION_URL = 'https://buymeacoffee.com/VinayJadli';
export const DEFAULT_UPI_ID = 'vinayjadli@upi';
export const DEFAULT_UPI_NAME = 'Vinay Jadli';
export const DEFAULT_UPI_QR_IMAGE = 'icons/upi-qr-placeholder.svg';

/**
 * Builds a standard NPCI UPI deep-link URI (upi://pay?...)
 */
export function buildUpiUri(upiId = DEFAULT_UPI_ID, payeeName = DEFAULT_UPI_NAME, amount = '') {
  const cleanId = (typeof upiId === 'string' && upiId.trim() && upiId.includes('@')) ? upiId.trim() : DEFAULT_UPI_ID;
  const cleanName = (typeof payeeName === 'string' && payeeName.trim()) ? payeeName.trim() : DEFAULT_UPI_NAME;
  let uri = `upi://pay?pa=${encodeURIComponent(cleanId)}&pn=${encodeURIComponent(cleanName)}&cu=INR&tn=${encodeURIComponent('Support UIExtract AI')}`;
  if (amount && !isNaN(Number(amount)) && Number(amount) > 0) {
    uri += `&am=${encodeURIComponent(String(amount))}`;
  }
  return uri;
}

/**
 * Normalizes any donation URL or handle into a valid HTTPS Buy Me a Coffee URL
 */
export function normalizeDonationUrl(url) {
  if (!url || typeof url !== 'string') return DEFAULT_DONATION_URL;
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_DONATION_URL;

  // 1. Full URL with scheme (e.g. https://buymeacoffee.com/dev, https://ko-fi.com/dev)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      // Only allow http and https protocols
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return DEFAULT_DONATION_URL;
      }
      if (!parsed.hostname || !parsed.hostname.includes('.')) {
        return DEFAULT_DONATION_URL;
      }
      const host = parsed.hostname.toLowerCase();
      if (host === 'buymeacoffee.com' || host === 'www.buymeacoffee.com') {
        const segments = parsed.pathname
          .split('/')
          .filter(Boolean)
          .map(s => encodeURIComponent(decodeURIComponent(s.replace(/^@+/, ''))));
        if (segments.length === 0) return DEFAULT_DONATION_URL;
        return 'https://buymeacoffee.com/' + segments.join('/') + (parsed.search || '') + (parsed.hash || '');
      }
      return parsed.toString();
    } catch {
      return DEFAULT_DONATION_URL;
    }
  }

  // 2. Domain without scheme (e.g. buymeacoffee.com/dev or ko-fi.com/dev)
  if (/^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/|\?|#|$)/i.test(trimmed)) {
    try {
      const parsed = new URL('https://' + trimmed);
      const host = parsed.hostname.toLowerCase();
      if (host === 'buymeacoffee.com' || host === 'www.buymeacoffee.com') {
        const segments = parsed.pathname
          .split('/')
          .filter(Boolean)
          .map(s => encodeURIComponent(decodeURIComponent(s.replace(/^@+/, ''))));
        if (segments.length === 0) return DEFAULT_DONATION_URL;
        return 'https://buymeacoffee.com/' + segments.join('/') + (parsed.search || '') + (parsed.hash || '');
      }
      return parsed.toString();
    } catch {
      return DEFAULT_DONATION_URL;
    }
  }

  // 3. Plain handle (e.g. 'custom_dev', '@custom_dev', '/custom_dev')
  const cleanHandle = trimmed.replace(/^[/@]+|[/]+$/g, '').trim();
  if (!cleanHandle || /[:/\\?#\s]/.test(cleanHandle)) {
    return DEFAULT_DONATION_URL;
  }

  return 'https://buymeacoffee.com/' + encodeURIComponent(decodeURIComponent(cleanHandle));
}

export const StorageKeys = {
  SESSION_CURRENT_SCAN: 'session_current_scan_',
  SESSION_PICKED_COMPONENT: 'session_picked_component_',
  SESSION_SCREENSHOT: 'session_screenshot_',
  SESSION_INSPECT_ACTIVE: 'session_inspect_active_',
  LOCAL_LIBRARY: 'ui_extract_library_snaps',
  LOCAL_SETTINGS: 'ui_extract_settings',
  PENDING_AI_INJECTION: 'pending_ai_injection',
  DONATION_URL: 'ui_extract_donation_url',
  UPI_ID: 'ui_extract_upi_id',
  UPI_QR_URL: 'ui_extract_upi_qr_url'
};


