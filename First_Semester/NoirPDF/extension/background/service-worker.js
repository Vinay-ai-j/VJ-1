// NoirPDF background service worker (MV3, ES module)
import { DEFAULT_SETTINGS, STORAGE_KEY, storageGet, storageSet, sanitizeSettings } from '../shared/config.js';

const MENU_TOGGLE = 'noir-toggle';
const MENU_READER = 'noir-open-reader';
const PDF_URL_RE = /^https?:\/\/[^#?]*\.pdf(?:[?#].*)?$/i;
const RESTRICTED_RE = /^(chrome|chrome-extension|chrome-search|chrome-untrusted|edge|about|devtools|view-source|moz-extension):/i;
const CHROME_STORE_RE = /^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/i;

// ------------------------------------------------------------------ helpers
const readerUrl = (fileUrl) =>
  chrome.runtime.getURL('viewer/viewer.html') + (fileUrl ? `?file=${encodeURIComponent(fileUrl)}` : '');

function parseUrl(url) {
  try { return new URL(url); } catch (e) { return null; }
}
const hostKeyOf = (url) => {
  const u = parseUrl(url);
  return (u && u.hostname) || 'localfile';
};
const isRestricted = (url) => !url || RESTRICTED_RE.test(url) || CHROME_STORE_RE.test(url);
const isPdfUrl = (url) => {
  const u = parseUrl(url);
  return !!u && /\.pdf$/i.test(u.pathname);
};

async function getActiveTab(tabId) {
  if (tabId != null) {
    try { return await chrome.tabs.get(tabId); } catch (e) { /* fallthrough */ }
  }
  let [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab) [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function fileAccessAllowed() {
  return new Promise((resolve) => {
    try {
      const r = chrome.extension.isAllowedFileSchemeAccess((v) => resolve(!!v));
      if (r && typeof r.then === 'function') r.then((v) => resolve(!!v), () => resolve(false));
    } catch (e) { resolve(false); }
  });
}

function sendToTab(tabId, msg) {
  return new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(tabId, msg, (res) => {
        if (chrome.runtime.lastError) resolve(null);
        else resolve(res || null);
      });
    } catch (e) { resolve(null); }
  });
}

/** Ping the content script; inject it programmatically if the tab pre-dates the extension. */
async function ensureContent(tab) {
  let res = await sendToTab(tab.id, { type: 'PING_NOIR' });
  if (res) return res;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content/content.js'] });
  } catch (e) {
    return null; // restricted page or file access disabled
  }
  return sendToTab(tab.id, { type: 'PING_NOIR' });
}

/** Default (stored) activation state for a URL, used when the content script can't answer. */
function defaultActive(settings, url) {
  const site = settings.sites[hostKeyOf(url)];
  if (site && site.enabled === true) return true;
  if (site && site.enabled === false) return false;
  return isPdfUrl(url) ? !!(settings.enabled && settings.autoDarkenPdfs) : false;
}

// ------------------------------------------------------------------ actions
async function getTabState(tabId) {
  const settings = await storageGet();
  const tab = await getActiveTab(tabId);
  const url = (tab && tab.url) || '';
  const u = parseUrl(url);
  const isLocalFile = !!u && u.protocol === 'file:';
  const restricted = isRestricted(url);
  const allowed = isLocalFile ? await fileAccessAllowed() : true;
  let isPdf = isPdfUrl(url);
  let tabEnabled = defaultActive(settings, url);
  if (tab && !restricted && (!isLocalFile || allowed)) {
    const ping = await sendToTab(tab.id, { type: 'PING_NOIR' });
    if (ping) {
      tabEnabled = !!ping.active;
      isPdf = isPdf || !!ping.isPdf;
    }
  } else if (restricted || (isLocalFile && !allowed)) {
    tabEnabled = false;
  }
  return {
    tabId: tab ? tab.id : null,
    url,
    hostname: (u && u.hostname) || '',
    isPdf,
    isLocalFile,
    isRestricted: restricted,
    fileAccessAllowed: allowed,
    tabEnabled,
    settings
  };
}

async function toggleTab(tabId, forceValue) {
  const tab = await getActiveTab(tabId);
  if (!tab || isRestricted(tab.url)) return { ok: false, error: 'restricted' };
  if (tab.url.startsWith('file:') && !(await fileAccessAllowed())) return { ok: false, error: 'file-access' };

  const settings = await storageGet();
  const ping = await ensureContent(tab);
  if (!ping) return { ok: false, error: 'inject-failed' };
  const target = typeof forceValue === 'boolean' ? forceValue : !ping.active;

  if (settings.rememberSite) {
    const key = hostKeyOf(tab.url);
    await storageSet({ sites: { [key]: { ...(settings.sites[key] || {}), enabled: target } } });
  }
  const fresh = await storageGet();
  await sendToTab(tab.id, target ? { type: 'APPLY_NOIR', settings: fresh } : { type: 'REMOVE_NOIR' });
  return { ok: true, tabEnabled: target, settings: fresh };
}

async function broadcastSettings(settings, tabId) {
  const tab = await getActiveTab(tabId);
  if (tab && !isRestricted(tab.url)) {
    const ping = await sendToTab(tab.id, { type: 'PING_NOIR' });
    if (ping && ping.active) await sendToTab(tab.id, { type: 'APPLY_NOIR', settings });
  }
  try {
    const viewers = await chrome.tabs.query({ url: chrome.runtime.getURL('viewer/*') });
    for (const v of viewers) sendToTab(v.id, { type: 'SETTINGS_UPDATED', settings });
  } catch (e) { /* ignore */ }
}

async function updateSettings(partial, tabId) {
  const clean = await storageSet(partial || {});
  await broadcastSettings(clean, tabId);
  return clean;
}

async function openReader(tabId) {
  const tab = await getActiveTab(tabId);
  const url = (tab && tab.url) || '';
  const pdf = (isPdfUrl(url) && /^(https?|file|ftp):/i.test(url)) ||
    (tab && !isRestricted(url) && (await sendToTab(tab.id, { type: 'PING_NOIR' }))?.isPdf && /^(https?|file):/i.test(url));
  const target = readerUrl(pdf ? url : '');
  if (tab && pdf) await chrome.tabs.update(tab.id, { url: target });
  else await chrome.tabs.create({ url: target });
  return { ok: true, opened: target };
}

// ------------------------------------------------------------------ events
chrome.runtime.onInstalled.addListener(async (details) => {
  const cur = await chrome.storage.local.get(STORAGE_KEY);
  await chrome.storage.local.set({ [STORAGE_KEY]: sanitizeSettings(cur[STORAGE_KEY] || DEFAULT_SETTINGS) });
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_TOGGLE, title: 'Toggle NoirPDF Dark Mode', contexts: ['page', 'frame', 'selection', 'action'] });
    chrome.contextMenus.create({ id: MENU_READER, title: 'Open in NoirPDF Reader', contexts: ['page', 'link', 'action'] });
  });
  if (details.reason === 'install') chrome.tabs.create({ url: readerUrl('') });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === MENU_TOGGLE) {
    await toggleTab(tab && tab.id);
  } else if (info.menuItemId === MENU_READER) {
    const link = info.linkUrl && /^https?:/i.test(info.linkUrl) ? info.linkUrl : null;
    if (link) await chrome.tabs.create({ url: readerUrl(link) });
    else await openReader(tab && tab.id);
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-dark-mode') await toggleTab();
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const url = changeInfo.url || (changeInfo.status === 'loading' && tab.url);
  if (!url || !PDF_URL_RE.test(url)) return;
  if (/[?&]noir_bypass=1(?:&|#|$)/.test(url)) return;
  const settings = await storageGet();
  if (!settings.autoOpenReader) return;
  chrome.tabs.update(tabId, { url: readerUrl(url) }).catch(() => {});
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return false;
  const run = async () => {
    switch (msg.type) {
      case 'GET_TAB_STATE': return getTabState(msg.tabId);
      case 'TOGGLE_TAB': return toggleTab(msg.tabId, msg.value);
      case 'UPDATE_SETTINGS': return { ok: true, settings: await updateSettings(msg.settings || msg.partial, msg.tabId) };
      case 'OPEN_READER': return openReader(msg.tabId);
      case 'CHECK_FILE_ACCESS': return { allowed: await fileAccessAllowed() };
      case 'OPEN_EXTENSION_SETTINGS':
        await chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
        return { ok: true };
      default: return undefined;
    }
  };
  const known = ['GET_TAB_STATE', 'TOGGLE_TAB', 'UPDATE_SETTINGS', 'OPEN_READER', 'CHECK_FILE_ACCESS', 'OPEN_EXTENSION_SETTINGS'];
  if (!known.includes(msg.type)) return false;
  run().then(sendResponse, (e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));
  return true;
});
