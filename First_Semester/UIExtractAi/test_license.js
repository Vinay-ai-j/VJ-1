// test_license.js - Unit tests for 100% Free & Unlimited License Module
import assert from 'assert';

// Mock chrome.storage.local for Node environment
const storageData = {};
global.chrome = {
  storage: {
    local: {
      get: async (key) => {
        if (typeof key === 'string') return { [key]: storageData[key] };
        if (Array.isArray(key)) {
          const res = {};
          key.forEach(k => { res[k] = storageData[k]; });
          return res;
        }
        return storageData;
      },
      set: async (items) => {
        Object.assign(storageData, items);
      },
      remove: async (key) => {
        delete storageData[key];
      }
    }
  }
};

import { getProStatus, activateLicenseKey, deactivateLicense } from './lib/license.js';

async function runLicenseTests() {
  console.log('Testing 100% Free & Unlimited status default...');
  const status = await getProStatus();
  assert.strictEqual(status.isPro, true, 'Status must be fully unlocked (isPro: true)');
  assert.strictEqual(status.status, 'free_unlimited', 'Tier status must be free_unlimited');
  assert.strictEqual(status.message, '100% Free & Unlimited', 'Message must confirm 100% Free & Unlimited');

  console.log('Testing activateLicenseKey stub...');
  const actRes = await activateLicenseKey('ANY-OR-NO-KEY');
  assert.strictEqual(actRes.success, true, 'Activation stub should succeed without payment');

  console.log('Testing deactivateLicense stub...');
  const deactRes = await deactivateLicense();
  assert.strictEqual(deactRes.success, true, 'Deactivation stub should succeed');
  const postStatus = await getProStatus();
  assert.strictEqual(postStatus.isPro, true, 'Extension remains fully unlocked and free');

  console.log('🎉 ALL FREE & UNLIMITED LICENSE TESTS PASSED!');
}

runLicenseTests();
