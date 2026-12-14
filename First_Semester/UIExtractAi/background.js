// background.js - Stateless MV3 Service Worker & Capture Coordinator
import { MessageType, StorageKeys } from './lib/messages.js';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!request || typeof request !== 'object') return false;
  const tabId = sender?.tab ? sender.tab.id : request.tabId;
  const targetWindowId = sender?.tab?.windowId || null;

  switch (request.action) {
    case MessageType.SCAN_PAGE: {
      if (!tabId) return sendResponse({ success: false, error: 'No active tab' });
      chrome.tabs.sendMessage(tabId, { action: 'SCAN_PAGE' }, (response) => {
        if (chrome.runtime.lastError) {
          chrome.scripting.executeScript({
            target: { tabId },
            files: ['content.js']
          }, () => {
            if (chrome.runtime.lastError) {
              return sendResponse({ success: false, error: chrome.runtime.lastError.message });
            }
            chrome.scripting.insertCSS({
              target: { tabId },
              files: ['content.css']
            }, () => {
              chrome.tabs.sendMessage(tabId, { action: 'SCAN_PAGE' }, (retryRes) => {
                if (chrome.runtime.lastError) {
                  return sendResponse({ success: false, error: chrome.runtime.lastError.message });
                }
                if (retryRes && retryRes.success) {
                  saveScanToSession(tabId, retryRes.data);
                }
                sendResponse(retryRes || { success: false, error: 'Failed to scan' });
              });
            });
          });
        } else {
          if (response && response.success) {
            saveScanToSession(tabId, response.data);
          }
          sendResponse(response);
        }
      });
      return true;
    }

    case 'CAPTURE_STRIP': {
      const tryCapture = (winId, isRetry = false) => {
        chrome.tabs.captureVisibleTab(winId, { format: 'png' }, (dataUrl) => {
          if (chrome.runtime.lastError) {
            if (!isRetry && winId !== null) {
              tryCapture(null, true);
            } else {
              sendResponse({ stripUrl: null, error: chrome.runtime.lastError.message });
            }
          } else {
            sendResponse({ stripUrl: dataUrl });
          }
        });
      };
      tryCapture(targetWindowId);
      return true;
    }

    case MessageType.CAPTURE_FULL_PAGE: {
      if (!tabId) return sendResponse({ success: false, error: 'No active tab' });
      ensureContentScriptInjected(tabId, () => {
        chrome.tabs.sendMessage(tabId, { action: 'CAPTURE_FULL_PAGE' }, (res) => {
          if (chrome.runtime.lastError) {
            sendResponse({ success: false, error: chrome.runtime.lastError.message });
          } else {
            sendResponse(res || { success: false });
          }
        });
      });
      return true;
    }

    case MessageType.CAPTURE_SCREENSHOT: {
      chrome.tabs.captureVisibleTab(targetWindowId, { format: 'png' }, (dataUrl) => {
        if (chrome.runtime.lastError) {
          sendResponse({ screenshotUrl: null, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ screenshotUrl: dataUrl });
        }
      });
      return true;
    }

    case MessageType.PICK_START: {
      if (!tabId) return sendResponse({ success: false });
      ensureContentScriptInjected(tabId, () => {
        chrome.tabs.sendMessage(tabId, { action: 'PICK_START' }, (res) => {
          if (chrome.runtime.lastError) {
            return sendResponse({ success: false, error: chrome.runtime.lastError.message });
          }
          setInspectState(tabId, true);
          sendResponse(res || { success: true, isPickerActive: true });
        });
      });
      return true;
    }

    case MessageType.PICK_STOP: {
      if (!tabId) return sendResponse({ success: false });
      chrome.tabs.sendMessage(tabId, { action: 'PICK_STOP' }, (res) => {
        if (chrome.runtime.lastError) {
          return sendResponse({ success: false, error: chrome.runtime.lastError.message });
        }
        setInspectState(tabId, false);
        sendResponse(res || { success: true, isPickerActive: false });
      });
      return true;
    }

    case 'PICK_TOGGLE': {
      if (!tabId) return sendResponse({ success: false });
      ensureContentScriptInjected(tabId, () => {
        chrome.tabs.sendMessage(tabId, { action: 'PICK_TOGGLE' }, (res) => {
          if (chrome.runtime.lastError) {
            return sendResponse({ success: false, error: chrome.runtime.lastError.message });
          }
          if (res && res.success) {
            setInspectState(tabId, res.isPickerActive);
          }
          sendResponse(res || { success: false });
        });
      });
      return true;
    }

    case 'PICK_STATUS': {
      if (!tabId) return sendResponse({ success: false, isPickerActive: false });
      chrome.tabs.sendMessage(tabId, { action: 'PICK_STATUS' }, (res) => {
        if (chrome.runtime.lastError) {
          return sendResponse({ success: false, isPickerActive: false });
        }
        sendResponse(res || { success: true, isPickerActive: false });
      });
      return true;
    }

    case 'PICK_STATUS_UPDATE': {
      if (tabId) {
        setInspectState(tabId, request.isActive);
      }
      sendResponse({ success: true });
      return true;
    }

    case MessageType.PICK_RESULT: {
      if (tabId && request.data) {
        if (chrome.storage?.session) {
          const key = StorageKeys.SESSION_PICKED_COMPONENT + tabId;
          chrome.storage.session.set({ [key]: request.data }).catch(() => {});
        }
        setInspectState(tabId, false);
      }
      sendResponse({ success: true });
      return true;
    }

    case 'PAGE_NAVIGATED': {
      sendResponse({ success: true });
      return true;
    }

    case MessageType.OPEN_SIDEPANEL: {
      if (chrome.sidePanel && tabId) {
        chrome.sidePanel.open({ tabId }).then(() => {
          sendResponse({ success: true });
        }).catch(err => {
          sendResponse({ success: false, error: err.message });
        });
      } else {
        sendResponse({ success: false, error: 'SidePanel API unavailable' });
      }
      return true;
    }

    default: {
      sendResponse({ success: false, error: 'Unknown action' });
      return false;
    }
  }
});

function ensureContentScriptInjected(tabId, callback) {
  chrome.tabs.sendMessage(tabId, { action: 'PICK_STATUS' }, (res) => {
    if (chrome.runtime.lastError) {
      chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js']
      }, () => {
        if (chrome.runtime.lastError) {
          return callback();
        }
        chrome.scripting.insertCSS({
          target: { tabId },
          files: ['content.css']
        }, () => {
          if (chrome.runtime.lastError) { /* ignore CSS injection error */ }
          callback();
        });
      });
    } else {
      callback();
    }
  });
}

function saveScanToSession(tabId, data) {
  if (chrome.storage?.session) {
    const key = StorageKeys.SESSION_CURRENT_SCAN + tabId;
    chrome.storage.session.set({ [key]: data }).catch(() => {});
  }
}

function setInspectState(tabId, isActive) {
  if (chrome.storage?.session) {
    const key = StorageKeys.SESSION_INSPECT_ACTIVE + tabId;
    chrome.storage.session.set({ [key]: isActive }).catch(() => {});
  }
}

// Clean up session and local storage when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  const shotKey = StorageKeys.SESSION_SCREENSHOT + tabId;
  if (chrome.storage?.session) {
    chrome.storage.session.remove([
      StorageKeys.SESSION_CURRENT_SCAN + tabId,
      StorageKeys.SESSION_PICKED_COMPONENT + tabId,
      shotKey,
      StorageKeys.SESSION_INSPECT_ACTIVE + tabId
    ]).catch(() => {});
  }
  if (chrome.storage?.local) {
    chrome.storage.local.remove(shotKey).catch(() => {});
  }
});
