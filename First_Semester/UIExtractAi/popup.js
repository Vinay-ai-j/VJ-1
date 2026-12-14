import { MessageType, StorageKeys, DEFAULT_DONATION_URL, DEFAULT_UPI_ID, DEFAULT_UPI_NAME, DEFAULT_UPI_QR_IMAGE, buildUpiUri, normalizeDonationUrl } from './lib/messages.js';
import { generateTonalScale, getContrastRatio } from './lib/color.js';
import {
  generateAIPrompt,
  generateSystemMarkdown,
  generateTailwindV3,
  generateTailwindV4,
  generateShadcnTheme,
  generateDesignTokensJSON,
  decompileHtmlToCleanJsx,
  generateComponentAIPrompt,
  convertSvgToReactComponent,
  generateCursorRules,
  generateCursorComposerPrompt,
  getColorHex,
  getFontFamily,
  getRadius
} from './lib/exporters.js';
import { mergeDesignSystems, mixDesignSlots } from './lib/merge.js';

let currentScanData = null;
let currentTabId = null;
let currentScreenshotUrl = null;
let isInspectModeActive = false;
let activeFormat = 'prompt';
let currentPickedElement = null;
let fullPageCapturePromise = null;
let isFullPageStitching = false;
let isFullPageReady = false;
let lastScannedTabUrl = null;

// Detect whether we are running in the side panel surface or the extension popup
const isSidePanel = typeof window !== 'undefined' && window.location.pathname.includes('sidepanel');

document.addEventListener('DOMContentLoaded', async () => {
  initFormatToggles();
  initCardShine();
  initActionButtons();
  await loadCurrentTabScan();
  await loadLibraryDrawer();
});

// Live reactive synchronization across surfaces (side panel & popup)
chrome.storage?.onChanged?.addListener((changes, areaName) => {
  if (areaName === 'session') {
    if (currentTabId) {
      const pickKey = StorageKeys.SESSION_PICKED_COMPONENT + currentTabId;
      if (changes[pickKey]?.newValue) {
        renderInspectedElement(changes[pickKey].newValue);
      }
      const inspectKey = StorageKeys.SESSION_INSPECT_ACTIVE + currentTabId;
      if (changes[inspectKey]?.newValue !== undefined) {
        isInspectModeActive = !!changes[inspectKey].newValue;
        updateInspectButtonUI(isInspectModeActive);
      }
      const scanKey = StorageKeys.SESSION_CURRENT_SCAN + currentTabId;
      if (changes[scanKey]?.newValue) {
        currentScanData = changes[scanKey].newValue;
        renderAllTokens(currentScanData);
      }
      const shotKey = StorageKeys.SESSION_SCREENSHOT + currentTabId;
      if (changes[shotKey]?.newValue) {
        currentScreenshotUrl = changes[shotKey].newValue;
        displayScreenshot(currentScreenshotUrl);
      }
      const fullShotKey = shotKey + '_isFull';
      if (changes[fullShotKey]?.newValue !== undefined) {
        isFullPageReady = !!changes[fullShotKey].newValue;
        if (isFullPageReady) {
          setSnapBadgeState('ready', '✔ Full Page Snap');
        }
      }
    }
  } else if (areaName === 'local') {
    if (changes[StorageKeys.DONATION_URL]) {
      const newUrl = normalizeDonationUrl(changes[StorageKeys.DONATION_URL].newValue);
      const buyCoffeeBtn = document.getElementById('buyCoffeeBtn');
      const headerCoffeeBtn = document.getElementById('headerCoffeeBtn');
      if (buyCoffeeBtn) buyCoffeeBtn.href = newUrl;
      if (headerCoffeeBtn) headerCoffeeBtn.href = newUrl;
    }
    if (changes[StorageKeys.LOCAL_LIBRARY]) {
      loadLibraryDrawer();
    }
    if (changes[StorageKeys.UPI_QR_URL]) {
      const qrImg = document.getElementById('upiQrImage');
      if (qrImg) qrImg.src = changes[StorageKeys.UPI_QR_URL].newValue || DEFAULT_UPI_QR_IMAGE;
    }
  }
});

// Sync sidepanel when switching active tabs in Chrome
chrome.tabs?.onActivated?.addListener(async () => {
  await loadCurrentTabScan();
});

// Sync sidepanel when current tab finishes navigating or reloading (ignore lazy-asset updates during full-page scroll)
chrome.tabs?.onUpdated?.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab?.active) {
    if (isFullPageStitching && tabId === currentTabId) return;
    if (tabId === currentTabId && tab.url && tab.url === lastScannedTabUrl && currentScanData) return;
    await loadCurrentTabScan();
  }
});

function initCardShine() {
  document.querySelectorAll('.ai-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
  });

  const designCard = document.getElementById('designCardWrapper');
  if (designCard) {
    designCard.addEventListener('mousemove', (e) => {
      const rect = designCard.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      designCard.style.setProperty('--card-mouse-x', `${x}px`);
      designCard.style.setProperty('--card-mouse-y', `${y}px`);
    });
  }
}

function initFormatToggles() {
  document.querySelectorAll('.toggle-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle-opt').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFormat = btn.getAttribute('data-format');
      updateCopyBtnLabel();
    });
  });
}

function updateCopyBtnLabel() {
  const labelMap = {
    prompt: 'Copy AI prompt to clipboard',
    system: 'Copy system.md schema to clipboard',
    tailwind: 'Copy Tailwind config to clipboard',
    shadcn: 'Copy Shadcn theme to clipboard'
  };
  const labelEl = document.getElementById('copySchemaBtnText');
  if (labelEl) labelEl.innerText = labelMap[activeFormat] || 'Copy to clipboard';
}

function getActiveFormattedContent(targetAI = 'Claude') {
  if (!currentScanData) return '';
  switch (activeFormat) {
    case 'system':
      return generateSystemMarkdown(currentScanData);
    case 'tailwind':
      return generateTailwindV4(currentScanData);
    case 'shadcn':
      return generateShadcnTheme(currentScanData);
    case 'prompt':
    default:
      return generateAIPrompt(currentScanData, targetAI);
  }
}

async function loadCurrentTabScan() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;
    currentTabId = tab.id;
    if (tab.url) lastScannedTabUrl = tab.url;

    if (tab.url) {
      try {
        const parsedUrl = new URL(tab.url);
        const domain = parsedUrl.hostname || parsedUrl.protocol.replace(':', '') || 'Live Site';
        const addressEl = document.getElementById('windowAddressBar');
        const siteEl = document.getElementById('siteDomain');
        if (addressEl) addressEl.innerText = domain;
        if (siteEl) siteEl.innerText = domain;
      } catch {}
    }

    const sessionKey = StorageKeys.SESSION_CURRENT_SCAN + tab.id;
    const shotKey = StorageKeys.SESSION_SCREENSHOT + tab.id;
    const fullShotKey = shotKey + '_isFull';
    const inspectKey = StorageKeys.SESSION_INSPECT_ACTIVE + tab.id;
    let session = {};
    if (chrome.storage?.session) {
      try {
        session = (await chrome.storage.session.get([sessionKey, shotKey, fullShotKey, inspectKey])) || {};
      } catch {}
    }

    // Inspect button state sync
    isInspectModeActive = !!session[inspectKey];
    updateInspectButtonUI(isInspectModeActive);

    chrome.tabs.sendMessage(tab.id, { action: 'PICK_STATUS' }, (res) => {
      if (chrome.runtime.lastError) return;
      if (res && res.success !== undefined) {
        isInspectModeActive = !!res.isPickerActive;
        updateInspectButtonUI(isInspectModeActive);
      }
    });

    if (session[sessionKey]) {
      currentScanData = session[sessionKey];
      renderAllTokens(currentScanData);
    } else {
      triggerFullScan(tab.id);
    }

    // Load cached screenshot from session, fallback to local storage (unlimitedStorage)
    let cachedShot = session[shotKey];
    let isCachedFull = !!session[fullShotKey];
    if (!cachedShot) {
      try {
        const local = await chrome.storage.local.get([shotKey, fullShotKey]);
        cachedShot = local[shotKey];
        isCachedFull = !!local[fullShotKey];
      } catch {}
    }

    if (cachedShot) {
      currentScreenshotUrl = cachedShot;
      displayScreenshot(currentScreenshotUrl);
      if (isCachedFull) {
        isFullPageReady = true;
        setSnapBadgeState('ready', '✔ Full Page Snap');
      } else {
        // Cached shot is only viewport snapshot: upgrade to full page
        triggerSnapCapture(tab.id);
      }
    } else {
      triggerSnapCapture(tab.id);
    }

    const pickKey = StorageKeys.SESSION_PICKED_COMPONENT + tab.id;
    let pickSession = {};
    if (chrome.storage?.session) {
      try {
        pickSession = (await chrome.storage.session.get(pickKey)) || {};
      } catch {}
    }
    if (pickSession[pickKey]) {
      renderInspectedElement(pickSession[pickKey]);
    }
  } catch (err) {
    const siteEl = document.getElementById('siteDomain');
    if (siteEl) siteEl.innerText = 'Restricted page';
  }
}

function updateInspectButtonUI(isActive) {
  const btn = document.getElementById('inspectElementBtn');
  if (!btn) return;
  if (isActive) {
    btn.classList.add('active');
    btn.setAttribute('title', 'Click to turn OFF Inspect Mode');
  } else {
    btn.classList.remove('active');
    btn.setAttribute('title', 'Click to turn ON Inspect Mode');
  }
}

function triggerFullScan(tabId) {
  const percentEl = document.getElementById('scanPercentText');
  const statusEl = document.getElementById('scanStatusTitle');
  const fillEl = document.getElementById('scanProgressFill');
  const dotEl = document.getElementById('scanPulseDot');
  const domainEl = document.getElementById('siteDomain');
  const snapBtnText = document.getElementById('snapBtnText');
  const designCardEl = document.getElementById('designCardWrapper');

  if (snapBtnText) snapBtnText.innerText = 'Scanning...';
  if (dotEl) dotEl.classList.add('scanning');
  if (designCardEl) designCardEl.classList.add('is-scanning');
  if (percentEl) percentEl.innerText = '35%';
  if (statusEl) statusEl.innerText = 'Scanning DOM elements...';
  if (fillEl) fillEl.style.width = '35%';
  if (domainEl) domainEl.innerText = 'Scanning...';

  setTimeout(() => {
    if (percentEl && percentEl.innerText === '35%') {
      percentEl.innerText = '75%';
      if (statusEl) statusEl.innerText = 'Extracting tokens & palette...';
      if (fillEl) fillEl.style.width = '75%';
    }
  }, 120);

  chrome.runtime.sendMessage({ action: MessageType.SCAN_PAGE, tabId }, (res) => {
    if (snapBtnText) snapBtnText.innerText = 'Snap again';
    if (dotEl) dotEl.classList.remove('scanning');
    if (designCardEl) designCardEl.classList.remove('is-scanning');

    if (res && res.success && res.data) {
      if (percentEl) percentEl.innerText = '100%';
      if (statusEl) statusEl.innerText = 'Extraction Complete';
      if (fillEl) fillEl.style.width = '100%';
      currentScanData = res.data;
      renderAllTokens(currentScanData);
    } else {
      if (percentEl) percentEl.innerText = '0%';
      if (fillEl) fillEl.style.width = '0%';
      if (statusEl) statusEl.innerText = 'Unable to scan';
      if (domainEl) domainEl.innerText = 'Unable to scan page';
    }
  });
}

// --- DUAL-STAGE SNAPSHOT ENGINE ---
// Stage 1: Instant capture (<50ms) displays website snap in window frame immediately
// Stage 2: Background delta-slice full page stitcher upgrades to full-height screenshot
function setSnapBadgeState(state, text) {
  const badge = document.getElementById('snapWindowBadge');
  const statusEl = document.getElementById('snapStatusText');
  if (badge) {
    badge.classList.remove('stitching', 'ready');
    if (state === 'stitching') {
      badge.classList.add('stitching');
      badge.innerText = text || '⚡ Stitching...';
    } else if (state === 'ready') {
      badge.classList.add('ready');
      badge.innerText = text || '✔ Full Page Snap';
    } else {
      badge.innerText = text || 'Full Page Snap';
    }
  }
  if (statusEl && text) {
    statusEl.innerText = text;
  }
}

function triggerSnapCapture(tabId) {
  if (isFullPageStitching && fullPageCapturePromise) {
    return fullPageCapturePromise;
  }

  const loadingEl = document.getElementById('screenshotLoading');
  const statusEl = document.getElementById('snapStatusText');

  if (loadingEl && !currentScreenshotUrl) {
    loadingEl.style.display = 'flex';
    if (statusEl) statusEl.innerText = 'Capturing live page snapshot...';
  }

  isFullPageReady = false;
  setSnapBadgeState('stitching', '⚡ Stitching Full Page...');

  // 1. Instant Viewport Snapshot (<50ms)
  try {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (!chrome.runtime.lastError && dataUrl) {
        if (!currentScreenshotUrl || !isFullPageReady) {
          currentScreenshotUrl = dataUrl;
          displayScreenshot(dataUrl, false);
        }
        const shotKey = StorageKeys.SESSION_SCREENSHOT + tabId;
        safeSetSessionStorage({ [shotKey]: dataUrl });
      }

      // 2. Upgrade to Full-Page Stitched Capture in Background
      upgradeToFullPageSnap(tabId);
    });
  } catch (e) {
    upgradeToFullPageSnap(tabId);
  }
}

function upgradeToFullPageSnap(tabId) {
  if (isFullPageStitching && fullPageCapturePromise) {
    return fullPageCapturePromise;
  }
  isFullPageStitching = true;
  setSnapBadgeState('stitching', '⚡ Stitching Full Page...');

  fullPageCapturePromise = new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ action: MessageType.CAPTURE_FULL_PAGE, tabId }, async (res) => {
        isFullPageStitching = false;
        const loadingEl = document.getElementById('screenshotLoading');

        if (res && res.success && res.captureData && res.captureData.strips && res.captureData.strips.length > 0) {
          const stitchedUrl = await stitchFullPageScreenshot(res.captureData);
          if (stitchedUrl) {
            currentScreenshotUrl = stitchedUrl;
            isFullPageReady = true;
            displayScreenshot(stitchedUrl, false);
            setSnapBadgeState('ready', '✔ Full Page Snap');

            const shotKey = StorageKeys.SESSION_SCREENSHOT + tabId;
            const fullShotKey = shotKey + '_isFull';
            safeSetSessionStorage({
              [shotKey]: stitchedUrl,
              [fullShotKey]: true
            });

            // Update pending AI injection payload with high-res full page screenshot if awaiting injection
            try {
              chrome.storage.local.get([StorageKeys.PENDING_AI_INJECTION], async (store) => {
                const pending = store?.[StorageKeys.PENDING_AI_INJECTION];
                if (pending && !pending.injected && Date.now() - pending.timestamp < 60000) {
                  const fullPng = await convertDataUrlToPng(stitchedUrl);
                  pending.imageBase64 = fullPng || stitchedUrl;
                  chrome.storage.local.set({ [StorageKeys.PENDING_AI_INJECTION]: pending });
                }
              });
            } catch (storageErr) {
              console.warn('[UIExtract AI] Could not update pending AI injection with stitched screenshot:', storageErr);
            }
            resolve(stitchedUrl);
            return;
          }
        }

        // If stitching did not produce a full image, fallback to whatever screenshot we have
        isFullPageStitching = false;
        setSnapBadgeState('ready', '✔ Full Page Snap');
        if (!currentScreenshotUrl && loadingEl) {
          loadingEl.style.display = 'none';
        }
        resolve(currentScreenshotUrl);
      });
    } catch (err) {
      isFullPageStitching = false;
      const loadingEl = document.getElementById('screenshotLoading');
      if (!currentScreenshotUrl && loadingEl) {
        loadingEl.style.display = 'none';
      }
      setSnapBadgeState('ready', '✔ Full Page Snap');
      resolve(currentScreenshotUrl);
    }
  });

  return fullPageCapturePromise;
}

async function safeSetSessionStorage(items) {
  try {
    if (chrome.storage?.session) {
      await chrome.storage.session.set(items);
    } else if (chrome.storage?.local) {
      await chrome.storage.local.set(items);
    }
  } catch (err) {
    console.warn('[UIExtract AI] Session storage error, persisting to local storage:', err);
    try {
      if (chrome.storage?.local) {
        await chrome.storage.local.set(items);
      }
    } catch (localErr) {
      console.warn('[UIExtract AI] Local storage error:', localErr);
    }
  }
}

// Precision Canvas Stitcher: delta slicing & WebP 0.8 compression
async function stitchFullPageScreenshot(captureData) {
  const { strips, viewportWidth } = captureData || {};
  if (!strips || strips.length === 0) return null;
  const validRawStrips = strips.filter(s => s && s.dataUrl);
  if (validRawStrips.length === 0) return null;
  if (validRawStrips.length === 1) return validRawStrips[0].dataUrl;

  const loadedStrips = await Promise.all(validRawStrips.map(s => {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve({ ...s, img, width: img.width, height: img.height });
      img.onerror = () => resolve(null);
      img.src = s.dataUrl;
    });
  }));

  const validStrips = loadedStrips.filter(Boolean);
  if (validStrips.length === 0) return null;

  const stripWidth = validStrips[0].width || 1280;
  const stripHeight = validStrips[0].height || 800;
  const dpr = (viewportWidth && viewportWidth > 0) ? (stripWidth / viewportWidth) : (window.devicePixelRatio || 1);

  let totalPixelHeight = stripHeight;
  for (let i = 1; i < validStrips.length; i++) {
    totalPixelHeight += Math.round((validStrips[i].delta || 0) * dpr);
  }
  totalPixelHeight = Math.max(stripHeight, totalPixelHeight);
  if (!totalPixelHeight || isNaN(totalPixelHeight) || totalPixelHeight <= 0) return validStrips[0].dataUrl;

  // Clamp max height to avoid exceeding GPU/canvas dimension limits
  const MAX_CANVAS_HEIGHT = 20000;
  totalPixelHeight = Math.min(totalPixelHeight, MAX_CANVAS_HEIGHT);

  const canvas = document.createElement('canvas');
  canvas.width = stripWidth;
  canvas.height = totalPixelHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return validStrips[0].dataUrl;

  ctx.drawImage(validStrips[0].img, 0, 0);
  let currentY = stripHeight;

  for (let i = 1; i < validStrips.length; i++) {
    const strip = validStrips[i];
    const delta = typeof strip.delta === 'number' && !isNaN(strip.delta) ? strip.delta : (stripHeight / dpr);
    const sliceHeight = Math.min(stripHeight, Math.max(0, Math.round(delta * dpr)));
    if (sliceHeight <= 0) continue;
    const sourceY = Math.max(0, stripHeight - sliceHeight);

    ctx.drawImage(
      strip.img,
      0, sourceY, stripWidth, sliceHeight,
      0, currentY, stripWidth, sliceHeight
    );
    currentY += sliceHeight;
  }

  // Downscale max width and height if needed to keep payload small & prevent GPU memory allocation limits
  const MAX_WIDTH = 1600;
  const MAX_HEIGHT = 12000;
  let finalCanvas = canvas;
  if (canvas.width > MAX_WIDTH || canvas.height > MAX_HEIGHT) {
    const scale = Math.min(MAX_WIDTH / canvas.width, MAX_HEIGHT / canvas.height);
    const scaledCanvas = document.createElement('canvas');
    scaledCanvas.width = Math.round(canvas.width * scale);
    scaledCanvas.height = Math.round(canvas.height * scale);
    const sCtx = scaledCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, scaledCanvas.width, scaledCanvas.height);
      finalCanvas = scaledCanvas;
    }
  }

  // Compress full-page stitched screenshot to WebP 0.8 quality
  let webpUrl = null;
  try {
    webpUrl = finalCanvas.toDataURL('image/webp', 0.8);
    if (!webpUrl || webpUrl.length < 100 || !webpUrl.startsWith('data:image/webp')) {
      webpUrl = finalCanvas.toDataURL('image/jpeg', 0.8);
    }
  } catch (canvasErr) {
    console.warn('[UIExtract AI] Canvas toDataURL failed, using top strip fallback:', canvasErr);
  }

  // Fallback to top strip if canvas rendering failed
  if (!webpUrl || webpUrl === 'data:,' || webpUrl.length < 100) {
    return validStrips[0].dataUrl;
  }

  return webpUrl;
}

function displayScreenshot(dataUrl, flash = false) {
  const imgEl = document.getElementById('pageScreenshot');
  const loadingEl = document.getElementById('screenshotLoading');
  if (imgEl && dataUrl) {
    imgEl.src = dataUrl;
    imgEl.style.display = 'block';
    if (loadingEl) loadingEl.style.display = 'none';

    if (flash) {
      imgEl.classList.remove('snap-flash-anim');
      void imgEl.offsetWidth; // trigger reflow
      imgEl.classList.add('snap-flash-anim');
    }
  }
}

function safeSetText(id, text) {
  const el = document.getElementById(id);
  if (el) el.innerText = (text !== undefined && text !== null) ? text : '';
}

function renderAllTokens(data) {
  if (!data) return;

  const domain = data.domain || data.title || 'Live Site';
  safeSetText('siteDomain', domain);
  safeSetText('windowAddressBar', domain);
  
  const surfaceHex = getColorHex(data.colors?.backgrounds?.[0], '#000000');
  const isDark = surfaceHex === '#000000' || surfaceHex.startsWith('#0') || surfaceHex.startsWith('#1');
  safeSetText('themeTag', isDark ? '🌙 Dark' : '☀️ Light');

  // PALETTE
  const paletteContainer = document.getElementById('paletteRows');
  if (paletteContainer) {
    paletteContainer.innerHTML = '';

    const primaryHex = getColorHex(data.colors?.accents?.[0], (isDark ? '#FFFFFF' : '#000000'));
    const accentHex = getColorHex(data.colors?.accents?.[1], (isDark ? '#71717A' : '#94A3B8'));
    const textHex = getColorHex(data.colors?.text?.[0], (isDark ? '#FFFFFF' : '#000000'));
    const mutedHex = getColorHex(data.colors?.text?.[1], (isDark ? '#949494' : '#71717A'));

    const paletteItems = [
      { role: 'primary', hex: primaryHex },
      { role: 'accent', hex: accentHex },
      { role: 'surface', hex: surfaceHex },
      { role: 'text', hex: textHex },
      { role: 'muted', hex: mutedHex }
    ];

    paletteItems.forEach(item => {
      const row = document.createElement('div');
      row.className = 'palette-row';
      row.innerHTML = `
        <div class="palette-left">
          <div class="palette-swatch" style="background-color: ${item.hex};"></div>
          <span class="palette-role">${item.role}</span>
        </div>
        <span class="palette-hex" title="Click to copy">${item.hex}</span>
      `;
      row.querySelector('.palette-hex')?.addEventListener('click', () => {
        copyTextToClipboard(item.hex, `Copied ${item.hex}!`);
      });
      paletteContainer.appendChild(row);
    });

    // DYNAMIC TONAL PALETTE GRADIENT ON PROGRESS BAR
    // Primary brand colors on RIGHT, secondary & tonal scale on LEFT
    const tonalScale = generateTonalScale(primaryHex);
    const leftTonal1 = tonalScale[1]?.hex || (isDark ? '#18181b' : '#f4f4f5');
    const leftTonal2 = tonalScale[3]?.hex || accentHex || (isDark ? '#3f3f46' : '#cbd5e1');
    const midTonal = tonalScale[5]?.hex || (isDark ? '#71717a' : '#94a3b8');
    const rightTonal = tonalScale[7]?.hex || primaryHex;
    const rightPrimary = primaryHex;

    const progressFill = document.getElementById('scanProgressFill');
    if (progressFill) {
      progressFill.style.setProperty('--bar-c1', leftTonal1);
      progressFill.style.setProperty('--bar-c2', leftTonal2);
      progressFill.style.setProperty('--bar-c3', midTonal);
      progressFill.style.setProperty('--bar-c4', rightTonal);
      progressFill.style.setProperty('--bar-primary', rightPrimary);
      progressFill.style.setProperty('--bar-glow', `${rightPrimary}55`);
      progressFill.style.background = `linear-gradient(90deg, ${leftTonal1} 0%, ${leftTonal2} 25%, ${midTonal} 50%, ${rightTonal} 75%, ${rightPrimary} 100%)`;
      progressFill.style.boxShadow = `0 0 14px ${rightPrimary}44`;
    }

    const pulseDot = document.getElementById('scanPulseDot');
    if (pulseDot) {
      pulseDot.style.background = rightPrimary;
      pulseDot.style.boxShadow = `0 0 8px ${rightPrimary}`;
    }
  }

  const primaryColorForScale = getColorHex(data.colors?.accents?.[0], (isDark ? '#FFFFFF' : '#000000'));
  const textHex = getColorHex(data.colors?.text?.[0], (isDark ? '#FFFFFF' : '#000000'));
  const mutedHex = getColorHex(data.colors?.text?.[1], (isDark ? '#949494' : '#71717A'));

  // TYPOGRAPHY
  const headingFont = getFontFamily(data.typography?.families, 'SF Pro / Inter');
  const bodyFont = getFontFamily(Array.isArray(data.typography?.families) && data.typography.families.length > 1 ? data.typography.families.slice(1) : data.typography?.families, headingFont);
  const typeScaleStr = (Array.isArray(data.typography?.sizes) ? data.typography.sizes.slice(-4).join(' / ') : (typeof data.typography?.sizes === 'string' ? data.typography.sizes : null)) || '48px / 24px / 16px / 12px';

  safeSetText('headingFont', `${headingFont} 700`);
  safeSetText('bodyFont', `${bodyFont} 14px 400, 1.4 line-height`);
  safeSetText('typeScale', typeScaleStr);

  // SPATIAL
  safeSetText('radiusValue', getRadius(data.radius, 0, '8px'));
  safeSetText('shadowValue', Array.isArray(data.shadows) ? (data.shadows[0] || '0 4px 12px rgba(0,0,0,0.1)') : (typeof data.shadows === 'string' && data.shadows.trim() ? data.shadows.trim() : '0 4px 12px rgba(0,0,0,0.1)'));
  safeSetText('spacingValue', Array.isArray(data.spacing) ? data.spacing.join(', ') : (typeof data.spacing === 'string' && data.spacing.trim() ? data.spacing.trim() : '4, 8, 12, 16, 20, 24, 28, 32, 40, 48'));

  // COMPONENTS
  const previewBtn = document.getElementById('previewBtn');
  const btnData = data.components?.buttons?.[0];
  if (previewBtn) {
    if (btnData) {
      previewBtn.innerText = btnData.text || 'Get Started';
      previewBtn.style.backgroundColor = btnData.bg || primaryColorForScale;
      previewBtn.style.color = btnData.color || (isDark ? '#000000' : '#ffffff');
      previewBtn.style.borderRadius = btnData.borderRadius || '8px';
      safeSetText('btnBgMeta', `bg: ${btnData.bg || primaryColorForScale}`);
      safeSetText('btnRadMeta', `r: ${btnData.borderRadius || '8px'}`);
      safeSetText('btnFontMeta', `font: ${btnData.fontWeight || '600'}`);
    } else {
      previewBtn.style.backgroundColor = primaryColorForScale;
      previewBtn.style.color = isDark ? '#000000' : '#ffffff';
      safeSetText('btnBgMeta', `bg: ${primaryColorForScale}`);
    }
  }

    // CARD & INPUT PREVIEWS
    const previewCard = document.getElementById('previewCard');
    const cardData = data.components?.cards?.[0];
    if (previewCard) {
      previewCard.style.borderRadius = getRadius(data.radius, 1, '8px');
      if (cardData?.bg && cardData.bg !== 'transparent') {
        previewCard.style.backgroundColor = cardData.bg;
      }
    }
    safeSetText('cardRadMeta', `r: ${getRadius(data.radius, 1, '12px')}`);
    safeSetText('inputFocusMeta', `focus: ${primaryColorForScale}`);

    // VIBE TAG INFERENCE
    const radNum = parseFloat(getRadius(data.radius, 0, '8px')) || 8;
    const vibeLabel = radNum === 0 ? 'sharp · brutalist' : radNum >= 16 ? 'playful · rounded' : isDark ? 'modern · sleek' : 'clean · editorial';
    safeSetText('vibeTag', vibeLabel);

  // TONAL SCALE Bar
  const tonalBar = document.getElementById('tonalScaleBar');
  if (tonalBar) {
    tonalBar.innerHTML = '';
    const tonalSteps = generateTonalScale(primaryColorForScale);
    tonalSteps.forEach(ts => {
      const box = document.createElement('div');
      box.className = 'tonal-box';
      box.title = `${ts.step}: ${ts.hex}`;
      box.innerHTML = `
        <div class="tonal-color" style="background-color: ${ts.hex};"></div>
        <span class="tonal-label">${ts.step}</span>
      `;
      box.addEventListener('click', () => copyTextToClipboard(ts.hex, `Copied ${ts.hex} (${ts.step})!`));
      tonalBar.appendChild(box);
    });
  }

  // CONTRAST
  const contrastStack = document.getElementById('contrastStack');
  if (contrastStack) {
    contrastStack.innerHTML = '';

    const c1 = getContrastRatio(textHex, surfaceHex);
    const c2 = getContrastRatio(primaryColorForScale, surfaceHex);
    const c3 = getContrastRatio(mutedHex, surfaceHex);

    const contrastItems = [
      { label: 'Text On Surface', ratio: c1.ratio, badge: c1.scoreBadge },
      { label: 'Primary On Surface', ratio: c2.ratio, badge: c2.scoreBadge },
      { label: 'Muted On Surface', ratio: c3.ratio, badge: c3.scoreBadge }
    ];

    contrastItems.forEach(ci => {
      const item = document.createElement('div');
      item.className = 'contrast-item';
      const badgeClass = ci.badge === 'AAA' ? 'grade-aaa' : ci.badge === 'Fail' ? 'grade-fail' : 'grade-aa';
      item.innerHTML = `
        <div class="contrast-left">
          <div class="contrast-icon">Aa</div>
          <span class="contrast-text">${ci.label}</span>
        </div>
        <div class="contrast-right">
          <span class="contrast-num">${ci.ratio}:1</span>
          <span class="grade-badge ${badgeClass}">${ci.badge}</span>
        </div>
      `;
      contrastStack.appendChild(item);
    });
  }

  // MOTION & EASING
  const motionDur = Array.isArray(data.motion?.durations) && data.motion.durations.length
    ? data.motion.durations.join(', ')
    : '150ms, 200ms';
  const motionEase = Array.isArray(data.motion?.easings) && data.motion.easings.length
    ? data.motion.easings[0]
    : 'cubic-bezier(0.16, 1, 0.3, 1)';
  safeSetText('motionDurationsVal', motionDur);
  safeSetText('motionEasingsVal', motionEase);

  // INLINE SVG HARVESTER
  const svgList = Array.isArray(data.svgs) ? data.svgs.filter(s => s && s.svgHtml) : [];
  safeSetText('svgCountBadge', String(svgList.length));
  const svgGrid = document.getElementById('svgHarvesterGrid');
  if (svgGrid) {
    svgGrid.innerHTML = '';
    if (svgList.length === 0) {
      const emptyMsg = document.createElement('span');
      emptyMsg.style.cssText = 'color:var(--text-dim); font-size:11px;';
      emptyMsg.textContent = 'No inline SVGs found on this page.';
      svgGrid.appendChild(emptyMsg);
    } else {
      svgList.slice(0, 8).forEach((svgItem, idx) => {
        const chip = document.createElement('button');
        chip.className = 'svg-harvester-chip';
        chip.title = `Click to copy <${svgItem.name || 'Icon'} /> as React TSX component`;
        const labelSpan = document.createElement('span');
        labelSpan.className = 'svg-chip-label';
        labelSpan.textContent = `⚛️ ${svgItem.name || `Icon ${idx + 1}`}`;
        const dimSpan = document.createElement('span');
        dimSpan.className = 'svg-chip-dim';
        dimSpan.textContent = `${svgItem.width || 24}×${svgItem.height || 24}`;
        chip.appendChild(labelSpan);
        chip.appendChild(dimSpan);
        chip.addEventListener('click', () => {
          const tsx = convertSvgToReactComponent(svgItem, idx);
          copyTextToClipboard(tsx, `✔ Copied ${svgItem.name || 'SVG'} as React TSX component!`);
        });
        svgGrid.appendChild(chip);
      });
    }
  }

  // CSS Variables
  const cssVarKeys = data.cssVariables ? Object.keys(data.cssVariables) : [];
  const toggleExtraBtn = document.getElementById('toggleExtraTokensBtn');
  if (cssVarKeys.length > 0) {
    const varsText = Object.entries(data.cssVariables).slice(0, 15).map(([k, v]) => `  ${k}: ${v};`).join('\n');
    safeSetText('cssVarsPre', `:root {\n${varsText}\n}`);
    if (toggleExtraBtn) toggleExtraBtn.innerText = `+${cssVarKeys.length} CSS variables in full brief`;
  } else {
    safeSetText('cssVarsPre', `:root {\n  /* No custom CSS variables declared on :root */\n}`);
    if (toggleExtraBtn) toggleExtraBtn.innerText = `+ View :root CSS variables`;
  }

  // Update token count badge safely without NaN
  let tokenCount = 0;
  if (data.colors) tokenCount += 5;
  if (Array.isArray(data.typography?.families)) tokenCount += data.typography.families.length;
  else if (data.typography?.families) tokenCount += 1;
  if (Array.isArray(data.typography?.sizes)) tokenCount += data.typography.sizes.length;
  else if (data.typography?.sizes) tokenCount += 1;
  if (Array.isArray(data.radius)) tokenCount += data.radius.length;
  else if (data.radius) tokenCount += 1;
  if (Array.isArray(data.spacing)) tokenCount += data.spacing.length;
  else if (data.spacing) tokenCount += 1;
  if (Array.isArray(data.components?.buttons)) tokenCount += data.components.buttons.length;
  if (Array.isArray(data.components?.cards)) tokenCount += data.components.cards.length;
  if (Array.isArray(data.components?.inputs)) tokenCount += data.components.inputs.length;
  if (Array.isArray(data.svgs)) tokenCount += data.svgs.length;
  if (data.motion) tokenCount += 2;

  safeSetText('tokensCountBadge', `${Math.max(tokenCount, 18)} tokens`);
}

function renderInspectedElement(picked) {
  if (!picked) return;
  currentPickedElement = picked;
  const banner = document.getElementById('inspectedBanner');
  const tagEl = document.getElementById('inspectedTag');
  const detailsEl = document.getElementById('inspectedDetails');
  const cropWrapper = document.getElementById('inspectedCropWrapper');
  const cropImg = document.getElementById('inspectedCropImg');
  const copyCropBtn = document.getElementById('copyCompCropBtn');
  if (banner) banner.style.display = 'flex';
  if (tagEl) tagEl.innerText = `<${picked.tagName}> ${picked.styles?.width || ''}x${picked.styles?.height || ''}`;
  if (detailsEl) detailsEl.innerText = `bg: ${picked.styles?.bg || 'transparent'} | text: ${picked.styles?.color || '#000'} | radius: ${picked.styles?.borderRadius || '0px'} | font: ${picked.styles?.fontSize || 'inherit'}`;
  if (picked.croppedScreenshot) {
    if (cropWrapper) cropWrapper.style.display = 'block';
    if (cropImg) cropImg.src = picked.croppedScreenshot;
    if (copyCropBtn) copyCropBtn.style.display = 'inline-flex';
  } else {
    if (cropWrapper) cropWrapper.style.display = 'none';
    if (copyCropBtn) copyCropBtn.style.display = 'none';
  }
}

function initActionButtons() {
  // Initialize and sync Buy Me a Coffee donation URLs
  chrome.storage?.local?.get([StorageKeys.DONATION_URL], (res) => {
    const donationUrl = normalizeDonationUrl(res?.[StorageKeys.DONATION_URL]);
    const buyCoffeeBtn = document.getElementById('buyCoffeeBtn');
    const headerCoffeeBtn = document.getElementById('headerCoffeeBtn');
    if (buyCoffeeBtn) buyCoffeeBtn.href = donationUrl;
    if (headerCoffeeBtn) headerCoffeeBtn.href = donationUrl;
  });

  // Toggle Expand / Collapse Design Tokens Section
  const toggleTokensBtn = document.getElementById('toggleDesignTokensBtn');
  const tokensBody = document.getElementById('designTokensBody');
  const extendChevron = document.getElementById('extendChevron');
  const extendLabel = document.getElementById('extendLabel');

  if (toggleTokensBtn && tokensBody) {
    toggleTokensBtn.addEventListener('click', (e) => {
      if (e.target?.closest && e.target.closest('button')) return;
      const isHidden = tokensBody.style.display === 'none';
      tokensBody.style.display = isHidden ? 'flex' : 'none';
      if (extendChevron) extendChevron.classList.toggle('expanded', isHidden);
      if (extendLabel) extendLabel.innerText = isHidden ? 'Collapse specs ▴' : 'Extend specs ▾';
    });
  }

  // When user clicks "Snap again": re-scans tokens & captures fresh screenshot with instant flash
  document.getElementById('snapAgainBtn')?.addEventListener('click', async () => {
    if (!currentTabId && chrome.tabs?.query) {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) currentTabId = tab.id;
      } catch {}
    }
    if (currentTabId) {
      triggerFullScan(currentTabId);
      triggerSnapCapture(currentTabId);
    }
  });

  // Toggle Inspect Mode ON / OFF
  document.getElementById('inspectElementBtn')?.addEventListener('click', async () => {
    if (!currentTabId && chrome.tabs?.query) {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) currentTabId = tab.id;
      } catch {}
    }
    if (!currentTabId) return;

    chrome.runtime.sendMessage({ action: 'PICK_TOGGLE', tabId: currentTabId }, (res) => {
      if (chrome.runtime.lastError || !res || !res.success) {
        showToast('⚠️ Inspect mode unavailable on this page');
        return;
      }
      isInspectModeActive = !!res.isPickerActive;
      updateInspectButtonUI(isInspectModeActive);

      if (isInspectModeActive) {
        showToast('🎯 Inspect Mode ON: Click any element to measure');
        // Only close popup in popup mode; in sidepanel mode, side panel stays open
        if (!isSidePanel) {
          setTimeout(() => window.close(), 300);
        }
      } else {
        showToast('✔ Inspect Mode OFF');
      }
    });
  });

  document.getElementById('closeInspectedBtn')?.addEventListener('click', () => {
    const banner = document.getElementById('inspectedBanner');
    if (banner) banner.style.display = 'none';
  });

  // 1-Click HTML-to-Clean-JSX Decompiler & Component AI Prompt Actions
  document.getElementById('copyJsxBtn')?.addEventListener('click', () => {
    if (!currentPickedElement) return;
    const cleanJsx = decompileHtmlToCleanJsx(currentPickedElement);
    copyTextToClipboard(cleanJsx, '✔ Clean React JSX component copied to clipboard!');
  });

  document.getElementById('copyCompPromptBtn')?.addEventListener('click', () => {
    if (!currentPickedElement) return;
    const compPrompt = generateComponentAIPrompt(currentPickedElement);
    if (currentPickedElement.croppedScreenshot) {
      copyPromptAndImageBridge(currentPickedElement.croppedScreenshot, compPrompt, 'Clipboard');
      showToast('✔ Component prompt + cropped image copied!');
    } else {
      copyTextToClipboard(compPrompt, '✔ Component recreation AI prompt copied to clipboard!');
    }
  });

  document.getElementById('copyCompCropBtn')?.addEventListener('click', () => {
    if (currentPickedElement?.croppedScreenshot) {
      copyImageToClipboard(currentPickedElement.croppedScreenshot);
    }
  });

  // Sidepanel open button with direct user-gesture execution (Chrome MV3 requirement)
  document.getElementById('sidepanelBtn')?.addEventListener('click', async () => {
    if (currentTabId) {
      if (chrome.sidePanel?.open) {
        try {
          await chrome.sidePanel.open({ tabId: currentTabId });
          window.close();
          return;
        } catch (err) {
          console.warn('[UIExtract AI] Direct sidePanel.open fallback to background:', err);
        }
      }
      chrome.runtime.sendMessage({ action: MessageType.OPEN_SIDEPANEL, tabId: currentTabId });
      window.close();
    }
  });

  // Clicking screenshot window copies image to clipboard
  const handleScreenshotCopy = async () => {
    let shot = currentScreenshotUrl;
    if (isFullPageStitching && fullPageCapturePromise) {
      showToast('⏳ Finishing full-page capture...');
      try {
        const fullShot = await Promise.race([
          fullPageCapturePromise,
          new Promise(r => setTimeout(() => r(null), 5500))
        ]);
        if (fullShot) shot = fullShot;
      } catch {}
    }
    if (shot) {
      copyImageToClipboard(shot);
    }
  };

  document.getElementById('screenshotWrapper')?.addEventListener('click', handleScreenshotCopy);
  document.getElementById('screenshotCard')?.addEventListener('click', handleScreenshotCopy);

  document.getElementById('toggleExtraTokensBtn')?.addEventListener('click', () => {
    const extraSec = document.getElementById('extraTokensSection');
    const toggleBtn = document.getElementById('toggleExtraTokensBtn');
    if (!extraSec) return;
    const isHidden = extraSec.style.display === 'none';
    extraSec.style.display = isHidden ? 'block' : 'none';
    const cssVarCount = currentScanData?.cssVariables ? Object.keys(currentScanData.cssVariables).length : 0;
    const collapsedLabel = cssVarCount > 0 ? `+${cssVarCount} CSS variables in full brief` : '+ View :root CSS variables';
    if (toggleBtn) toggleBtn.innerText = isHidden ? '- Collapse extra tokens' : collapsedLabel;
  });

  // AI Cards with Auto-Injection into Chat Input
  const aiDestinations = {
    claude: 'https://claude.ai/new',
    chatgpt: 'https://chatgpt.com/',
    gemini: 'https://gemini.google.com/app',
    aistudio: 'https://aistudio.google.com/prompts/new_chat',
    lovable: 'https://lovable.dev/',
    v0: 'https://v0.dev/',
    bolt: 'https://bolt.new/',
    cursor: null
  };

  document.querySelectorAll('.ai-card').forEach(card => {
    card.addEventListener('click', async () => {
      if (!currentScanData) {
        showToast('⚠️ Scan page first or click "Snap again"');
        return;
      }
      const aiType = card.getAttribute('data-ai');

      // Cursor Special Flow: Download .cursorrules and copy Vision-First Cursor prompt
      if (aiType === 'cursor') {
        const rulesContent = generateCursorRules(currentScanData);
        downloadBlobFile('.cursorrules', rulesContent, 'text/plain');
        const cursorPrompt = generateAIPrompt(currentScanData, 'Cursor');
        copyTextToClipboard(cursorPrompt, '✔ .cursorrules downloaded & Cursor prompt copied to clipboard!');
        return;
      }

      const promptContent = generateAIPrompt(currentScanData, aiType);

      // Await full-page stitch completion if in progress so AI receives the complete full page screenshot
      let shotToInject = currentScreenshotUrl;
      if (isFullPageStitching && fullPageCapturePromise) {
        showToast('⏳ Finishing full-page capture...');
        try {
          const fullShot = await Promise.race([
            fullPageCapturePromise,
            new Promise(r => setTimeout(() => r(null), 5500))
          ]);
          if (fullShot) {
            shotToInject = fullShot;
            currentScreenshotUrl = fullShot;
          }
        } catch (e) {
          console.warn('[UIExtract AI] Awaiting full-page capture timed out or errored:', e);
        }
      }

      // Guarantee screenshot capture if background full-page stitcher hasn't finished yet and no screenshot
      if (!shotToInject) {
        try {
          shotToInject = await new Promise((resolve) => {
            chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
              if (!chrome.runtime.lastError && dataUrl) {
                currentScreenshotUrl = dataUrl;
                resolve(dataUrl);
              } else {
                resolve(null);
              }
            });
          });
        } catch (e) {
          console.warn('[UIExtract AI] Fallback tab capture error:', e);
        }
      }

      // Convert to standard PNG format to ensure universal AI parser compatibility
      let finalShotPng = shotToInject;
      if (shotToInject && typeof shotToInject === 'string' && shotToInject.startsWith('data:image/webp')) {
        try {
          finalShotPng = await convertDataUrlToPng(shotToInject);
        } catch (convErr) {
          finalShotPng = shotToInject;
        }
      }
      
      const payload = {
        target: aiType,
        prompt: promptContent,
        imageBase64: finalShotPng || shotToInject,
        timestamp: Date.now()
      };
      await chrome.storage.local.set({ [StorageKeys.PENDING_AI_INJECTION]: payload });

      const label = card.querySelector('.ai-label')?.innerText || aiType;
      await copyPromptAndImageBridge(finalShotPng || shotToInject, promptContent, label);

      const url = aiDestinations[aiType];
      if (url) {
        if (chrome.tabs?.create) {
          chrome.tabs.create({ url }, () => {
            if (chrome.runtime.lastError) {
              window.open(url, '_blank');
            }
          });
        } else {
          window.open(url, '_blank');
        }
      }
    });
  });

  document.getElementById('copySchemaBtn')?.addEventListener('click', () => {
    if (!currentScanData) {
      showToast('⚠️ Scan page first or click "Snap again"');
      return;
    }
    const content = getActiveFormattedContent();
    const toastMap = {
      prompt: '✔ AI prompt copied to clipboard!',
      system: '✔ system.md schema copied to clipboard!',
      tailwind: '✔ Tailwind config copied to clipboard!',
      shadcn: '✔ Shadcn theme copied to clipboard!'
    };
    copyTextToClipboard(content, toastMap[activeFormat] || '✔ Design schema copied to clipboard!');
  });

  document.getElementById('openLibraryBtn')?.addEventListener('click', () => {
    const drawer = document.getElementById('libraryDrawer');
    if (drawer) drawer.style.display = drawer.style.display === 'none' ? 'flex' : 'none';
  });

  document.getElementById('closeDrawerBtn')?.addEventListener('click', () => {
    const drawer = document.getElementById('libraryDrawer');
    if (drawer) drawer.style.display = 'none';
  });

  document.getElementById('saveCurrentSnapBtn')?.addEventListener('click', async () => {
    if (!currentScanData) return;
    await saveSnapToStorage(currentScanData);
    showToast('✔ Saved to Snap Library!');
  });

  // Footer button: 1-Click Copy Full-Page PNG (replaces duplicate Save Snap)
  document.getElementById('saveSnapFooterBtn')?.addEventListener('click', handleScreenshotCopy);

  // Visual Design Slot Mixer Action
  document.getElementById('runSlotMixerBtn')?.addEventListener('click', async () => {
    const res = await chrome.storage.local.get(StorageKeys.LOCAL_LIBRARY);
    const snaps = (res && res[StorageKeys.LOCAL_LIBRARY]) || [];
    const validSnaps = Array.isArray(snaps) ? snaps.filter(s => s && typeof s === 'object') : [];

    const getSnap = (id) => id ? validSnaps.find(s => s && s.id === id) : currentScanData;
    const navSnap = getSnap(document.getElementById('slotNavbarSelect')?.value) || currentScanData;
    const heroSnap = getSnap(document.getElementById('slotHeroSelect')?.value) || currentScanData;
    const cardsSnap = getSnap(document.getElementById('slotCardsSelect')?.value) || currentScanData;
    const footerSnap = getSnap(document.getElementById('slotFooterSelect')?.value) || currentScanData;

    if (!navSnap && !heroSnap && !cardsSnap && !footerSnap) {
      showToast('⚠️ Scan or save at least one snap first');
      return;
    }

    const mixed = mixDesignSlots({
      navbarSnap: navSnap,
      heroSnap: heroSnap,
      cardsSnap: cardsSnap,
      footerSnap: footerSnap
    });

    if (mixed && mixed.masterPrompt) {
      copyTextToClipboard(mixed.masterPrompt, '✔ Master Blueprint Prompt copied to clipboard!');
    }
  });

  // Client-side Blob URL anchor download (no "downloads" permission needed)
  document.getElementById('downloadTokensBtn')?.addEventListener('click', () => {
    if (!currentScanData) {
      showToast('⚠️ Scan page first or click "Snap again"');
      return;
    }
    const filename = `${(currentScanData.domain || 'design-tokens').replace(/[^a-z0-9]/gi, '_')}.tokens.json`;
    downloadBlobFile(filename, generateDesignTokensJSON(currentScanData), 'application/json');
    showToast('✔ Tokens .json downloaded!');
  });

  // Initialize donation link href from storage on startup
  if (chrome.storage?.local) {
    chrome.storage.local.get(StorageKeys.DONATION_URL, (stored) => {
      if (chrome.runtime.lastError) return;
      if (stored && stored[StorageKeys.DONATION_URL]) {
        const btn = document.getElementById('buyCoffeeBtn');
        if (btn) btn.href = normalizeDonationUrl(stored[StorageKeys.DONATION_URL]);
      }
    });
  }

  // Buy Me a Coffee / Support Donation Action Handler
  const handleDonationClick = async (e, elementId) => {
    e.preventDefault();
    try {
      const btn = document.getElementById(elementId);
      let targetUrl = btn?.getAttribute('href') || DEFAULT_DONATION_URL;
      if (chrome.storage?.local) {
        try {
          const stored = await chrome.storage.local.get(StorageKeys.DONATION_URL);
          if (stored && stored[StorageKeys.DONATION_URL]) {
            targetUrl = normalizeDonationUrl(stored[StorageKeys.DONATION_URL]);
          }
        } catch {}
      }
      targetUrl = normalizeDonationUrl(targetUrl);
      if (chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({ url: targetUrl }, () => {
          if (chrome.runtime.lastError) {
            window.open(targetUrl, '_blank', 'noopener,noreferrer');
          }
        });
      } else {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      window.open(DEFAULT_DONATION_URL, '_blank', 'noopener,noreferrer');
    }
  };

  document.getElementById('buyCoffeeBtn')?.addEventListener('click', (e) => handleDonationClick(e, 'buyCoffeeBtn'));
  document.getElementById('headerCoffeeBtn')?.addEventListener('click', (e) => handleDonationClick(e, 'headerCoffeeBtn'));

  // Zero-Fee Indian UPI Support Drawer Wiring
  let selectedUpiAmount = '49';
  let currentUpiId = DEFAULT_UPI_ID;

  const updateUpiLinkUI = () => {
    const upiDisplay = document.getElementById('upiIdDisplay');
    const upiLink = document.getElementById('upiIntentLink');
    if (upiDisplay) upiDisplay.textContent = currentUpiId;
    if (upiLink) upiLink.href = buildUpiUri(currentUpiId, DEFAULT_UPI_NAME, selectedUpiAmount);
  };

  if (chrome.storage?.local) {
    chrome.storage.local.get([StorageKeys.UPI_ID, StorageKeys.UPI_QR_URL], (stored) => {
      if (!chrome.runtime.lastError && stored) {
        if (stored[StorageKeys.UPI_ID]) {
          currentUpiId = stored[StorageKeys.UPI_ID];
          updateUpiLinkUI();
        }
        if (stored[StorageKeys.UPI_QR_URL]) {
          const qrImg = document.getElementById('upiQrImage');
          if (qrImg) qrImg.src = stored[StorageKeys.UPI_QR_URL];
        }
      }
    });
  }
  updateUpiLinkUI();

  document.getElementById('toggleUpiDrawerBtn')?.addEventListener('click', () => {
    const drawer = document.getElementById('upiSupportDrawer');
    if (drawer) drawer.style.display = drawer.style.display === 'none' ? 'flex' : 'none';
  });

  document.getElementById('closeUpiDrawerBtn')?.addEventListener('click', () => {
    const drawer = document.getElementById('upiSupportDrawer');
    if (drawer) drawer.style.display = 'none';
  });

  document.querySelectorAll('.upi-amt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.upi-amt-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedUpiAmount = btn.getAttribute('data-amt') || '49';
      updateUpiLinkUI();
    });
  });

  document.getElementById('copyUpiIdBtn')?.addEventListener('click', () => {
    copyTextToClipboard(currentUpiId, `✔ Copied UPI ID: ${currentUpiId}`);
  });

  document.getElementById('upiIntentLink')?.addEventListener('click', () => {
    const uri = buildUpiUri(currentUpiId, DEFAULT_UPI_NAME, selectedUpiAmount);
    copyTextToClipboard(currentUpiId, `✔ UPI ID (${currentUpiId}) copied & opening UPI link!`);
  });
}

// Client-side Blob URL anchor download utility
function downloadBlobFile(filename, content, mimeType = 'text/plain') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  const mountEl = document.body || document.documentElement;
  if (mountEl) mountEl.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 100);
}

async function saveSnapToStorage(data) {
  const res = await chrome.storage.local.get(StorageKeys.LOCAL_LIBRARY);
  const snaps = (res && res[StorageKeys.LOCAL_LIBRARY]) || [];

  const snapItem = {
    id: 'snap_' + Date.now(),
    date: new Date().toLocaleDateString(),
    title: data.title || data.domain,
    url: data.url,
    domain: data.domain,
    colors: data.colors,
    typography: data.typography,
    radius: data.radius,
    components: data.components
  };
  snaps.unshift(snapItem);
  await chrome.storage.local.set({ [StorageKeys.LOCAL_LIBRARY]: snaps.slice(0, 100) });
  await loadLibraryDrawer();
}

async function loadLibraryDrawer() {
  const res = await chrome.storage.local.get(StorageKeys.LOCAL_LIBRARY);
  const rawSnaps = (res && res[StorageKeys.LOCAL_LIBRARY]) || [];
  const snaps = Array.isArray(rawSnaps) ? rawSnaps.filter(s => s && typeof s === 'object') : [];
  const countEl = document.getElementById('savedSnapCount');
  if (countEl) countEl.innerText = snaps.length;

  const listEl = document.getElementById('drawerSnapList');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (snaps.length === 0) {
    listEl.innerHTML = '<span style="color:var(--text-dim); font-size:11px;">No saved snaps yet. Click "Save Current Snap" above.</span>';
    return;
  }

    snaps.forEach(snap => {
      const item = document.createElement('div');
      item.className = 'drawer-item';
      const titleSpan = document.createElement('span');
      titleSpan.style.cssText = 'font-weight:600; max-width:180px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';
      titleSpan.textContent = snap.domain || snap.title || 'Saved Snap';

      const btnContainer = document.createElement('div');
      btnContainer.style.cssText = 'display:flex; gap:4px;';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'header-tool-btn';
      copyBtn.style.cssText = 'padding:2px 6px;';
      copyBtn.title = 'Copy prompt';
      copyBtn.textContent = '📋';

      const delBtn = document.createElement('button');
      delBtn.className = 'header-tool-btn';
      delBtn.style.cssText = 'padding:2px 6px; color:#ef4444;';
      delBtn.title = 'Delete';
      delBtn.textContent = '🗑';

      btnContainer.appendChild(copyBtn);
      btnContainer.appendChild(delBtn);
      item.appendChild(titleSpan);
      item.appendChild(btnContainer);
    copyBtn.onclick = () => {
      const prompt = generateAIPrompt(snap, 'Claude');
      copyTextToClipboard(prompt, '✔ Snap prompt copied!');
    };
    delBtn.onclick = async () => {
      const updated = snaps.filter(s => s && s.id !== snap.id);
      await chrome.storage.local.set({ [StorageKeys.LOCAL_LIBRARY]: updated });
      await loadLibraryDrawer();
    };
    listEl.appendChild(item);
  });

  updateSlotMixerOptions(snaps);
}

function updateSlotMixerOptions(snaps) {
  const selects = [
    document.getElementById('slotNavbarSelect'),
    document.getElementById('slotHeroSelect'),
    document.getElementById('slotCardsSelect'),
    document.getElementById('slotFooterSelect')
  ];

  const validSnaps = Array.isArray(snaps) ? snaps.filter(s => s && typeof s === 'object') : [];

  selects.forEach(sel => {
    if (!sel) return;
    const currentVal = sel.value;
    sel.innerHTML = '<option value="">Current Scan (Default)</option>';
    validSnaps.forEach(snap => {
      const opt = document.createElement('option');
      opt.value = snap.id || '';
      opt.textContent = snap.domain || snap.title || 'Saved Snap';
      sel.appendChild(opt);
    });
    sel.value = currentVal;
  });
}

function copyTextToClipboard(text, toastMsg) {
  if (!text) return;
  if (navigator?.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(toastMsg);
    }).catch(() => {
      showToast(toastMsg || 'Copied to clipboard!');
    });
  } else {
    showToast(toastMsg || 'Copied to clipboard!');
  }
}

async function copyImageToClipboard(dataUrl) {
  if (!dataUrl) return;
  try {
    if (!navigator?.clipboard?.write || typeof ClipboardItem === 'undefined') {
      showToast('Image ready');
      return;
    }
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    let pngBlob = blob;
    if (blob.type !== 'image/png') {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = dataUrl;
      });
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      const cCtx = c.getContext('2d');
      if (cCtx) {
        cCtx.drawImage(img, 0, 0);
        pngBlob = await new Promise(r => c.toBlob(r, 'image/png'));
      }
    }
    if (pngBlob) {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob })
      ]);
      showToast('✔ Screenshot image copied to clipboard!');
    } else {
      showToast('Image ready');
    }
  } catch (err) {
    showToast('Image ready');
  }
}

// Convert WebP or canvas data URLs to clean PNG data URLs
async function convertDataUrlToPng(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  if (dataUrl.startsWith('data:image/png')) return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(c.toDataURL('image/png'));
        } else {
          resolve(dataUrl);
        }
      } catch (err) {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// Clipboard bridge: primes the system clipboard with PNG image and prompt text
async function copyPromptAndImageBridge(shotDataUrl, promptContent, label) {
  let imageCopied = false;
  if (shotDataUrl && navigator?.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    try {
      const res = await fetch(shotDataUrl);
      const blob = await res.blob();
      let pngBlob = blob;
      if (blob.type !== 'image/png') {
        const img = new Image();
        await new Promise((resImg, rejImg) => {
          img.onload = resImg;
          img.onerror = rejImg;
          img.src = shotDataUrl;
        });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        const cCtx = c.getContext('2d');
        if (cCtx) {
          cCtx.drawImage(img, 0, 0);
          pngBlob = await new Promise(r => c.toBlob(r, 'image/png'));
        }
      }
      if (pngBlob) {
        try {
          // Attempt dual-type item first (both image/png and text/plain)
          await navigator.clipboard.write([
            new ClipboardItem({
              'image/png': pngBlob,
              'text/plain': new Blob([promptContent], { type: 'text/plain' })
            })
          ]);
          imageCopied = true;
        } catch (multiErr) {
          // Fallback: write image/png only
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': pngBlob })
          ]);
          imageCopied = true;
        }
      }
    } catch (clipErr) {
      console.warn('[UIExtract AI] Image bridge clipboard write failed:', clipErr);
    }
  }

  if (imageCopied) {
    showToast(`⚡ Auto-loading into ${label}! (Image primed on Ctrl+V)`);
  } else {
    copyTextToClipboard(promptContent, `⚡ Auto-loading prompt & snapshot into ${label}...`);
  }
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.innerText = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2200);
}
