// NoirPDF Standalone Reader Controller
import * as pdfjsLib from '../lib/pdfjs/pdf.min.mjs';
import { getTheme, storageGet, storageSet, resetTuning, DEFAULT_SETTINGS } from '../shared/config.js';
import { applySmartDarkToCanvas, extractImageRegions } from './smart-invert.js';
import { exportDarkPdf } from './exporter.js';

const hasChromeRuntime = typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function';
pdfjsLib.GlobalWorkerOptions.workerSrc = hasChromeRuntime
  ? chrome.runtime.getURL('lib/pdfjs/pdf.worker.min.mjs')
  : '../lib/pdfjs/pdf.worker.min.mjs';

const $ = (id) => document.getElementById(id);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  pdfDoc: null,
  docName: '',
  numPages: 0,
  currentPage: 1,
  scale: 1.25,
  settings: { ...DEFAULT_SETTINGS },
  compareOriginal: false,
  comparePeek: false,
  rulerActive: false,
  rulerHeight: 68,
  rulerY: Math.round(window.innerHeight * 0.45),
  sidebarTab: 'thumbnails',
  slots: new Map(), // pageNum -> slot object
  cacheOrder: [],   // LRU of pageNums with rawCanvas allocated
  search: { query: '', matches: [], index: -1, textCache: new Map() },
  exportAbort: null,
  renderEpoch: 0
};

const MAX_RAW_CACHE = 24;
const MIN_SCALE = 0.4;
const MAX_SCALE = 3.5;

let renderObserver = null;
let pageObserver = null;
let recolorTimer = null;
let dragDepth = 0;

// ------------------------------------------------------------------ UI helpers
function showToast(message, type = 'info') {
  const container = $('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('visible'));
  setTimeout(() => {
    el.classList.remove('visible');
    setTimeout(() => el.remove(), 260);
  }, 2800);
}

function showError(message) {
  const banner = $('error-banner');
  const msgEl = $('error-message');
  if (msgEl) msgEl.textContent = message;
  if (banner) {
    banner.hidden = false;
    banner.classList.add('visible');
  }
}

function hideError() {
  const banner = $('error-banner');
  if (banner) {
    banner.hidden = true;
    banner.classList.remove('visible');
  }
}

function setPopoverOpen(open) {
  const pop = $('theme-popover');
  const btn = $('btn-theme-toggle');
  if (!pop) return;
  if (open) setSearchOpen(false);
  pop.hidden = !open;
  pop.classList.toggle('open', open);
  if (btn) btn.setAttribute('aria-expanded', String(open));
}

function setSearchOpen(open) {
  const bar = $('search-bar');
  const btn = $('btn-search-toggle');
  if (!bar) return;
  if (open) setPopoverOpen(false);
  bar.hidden = !open;
  bar.classList.toggle('open', open);
  if (btn) btn.setAttribute('aria-pressed', String(open));
  if (open) {
    const inp = $('search-input');
    if (inp) { inp.focus(); inp.select(); }
  } else {
    clearSearchHighlights();
  }
}

function setModalOpen(open) {
  const modal = $('export-modal');
  if (!modal) return;
  modal.hidden = !open;
  modal.classList.toggle('open', open);
}

function syncSettingsUI() {
  const s = state.settings;
  document.body.setAttribute('data-theme', s.theme);
  $$('[data-theme-btn]').forEach((btn) => {
    const active = btn.getAttribute('data-theme-btn') === s.theme;
    btn.classList.toggle('active', active);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-checked', String(active));
  });
  const smartEl = $('viewer-smart-images');
  if (smartEl) smartEl.checked = !!s.smartImages;
  const bEl = $('viewer-brightness');
  if (bEl) bEl.value = String(s.brightness);
  const bVal = $('viewer-brightness-val');
  if (bVal) bVal.textContent = `${s.brightness}%`;
  const cEl = $('viewer-contrast');
  if (cEl) cEl.value = String(s.contrast);
  const cVal = $('viewer-contrast-val');
  if (cVal) cVal.textContent = `${s.contrast}%`;
  const wEl = $('viewer-warmth');
  if (wEl) wEl.value = String(s.warmth);
  const wVal = $('viewer-warmth-val');
  if (wVal) wVal.textContent = `${s.warmth}%`;
}

function updateNavUI() {
  const pageInput = $('page-input');
  const pageCount = $('page-count');
  const prevBtn = $('btn-prev-page');
  const nextBtn = $('btn-next-page');
  const zoomVal = $('zoom-value');
  if (pageInput) pageInput.value = state.numPages ? String(state.currentPage) : '0';
  if (pageCount) pageCount.textContent = String(state.numPages || 0);
  if (prevBtn) prevBtn.disabled = !state.pdfDoc || state.currentPage <= 1;
  if (nextBtn) nextBtn.disabled = !state.pdfDoc || state.currentPage >= state.numPages;
  if (zoomVal) zoomVal.textContent = `${Math.round(state.scale * 100)}%`;

  $$('#thumbnails-container .thumb-item').forEach((el) => {
    const isCur = Number(el.dataset.page) === state.currentPage;
    el.classList.toggle('active', isCur);
    el.classList.toggle('is-active', isCur);
  });
}

function updateCompareUI() {
  const showingOriginal = state.compareOriginal || state.comparePeek;
  document.body.classList.toggle('compare-original', showingOriginal);
  const btn = $('btn-compare-toggle');
  if (btn) {
    btn.classList.toggle('active', showingOriginal);
    btn.setAttribute('aria-pressed', String(showingOriginal));
  }
}

// ------------------------------------------------------------------ Document loading
function cleanupDocument() {
  state.renderEpoch++;
  if (renderObserver) { renderObserver.disconnect(); renderObserver = null; }
  if (pageObserver) { pageObserver.disconnect(); pageObserver = null; }
  for (const slot of state.slots.values()) {
    if (slot.renderTask) { try { slot.renderTask.cancel(); } catch (e) { /* ignore */ } }
    if (slot.rawCanvas) { slot.rawCanvas.width = 0; slot.rawCanvas.height = 0; }
  }
  state.slots.clear();
  state.cacheOrder = [];
  state.search = { query: '', matches: [], index: -1, textCache: new Map() };
  if (state.pdfDoc) {
    try { state.pdfDoc.destroy(); } catch (e) { /* ignore */ }
    state.pdfDoc = null;
  }
  const pagesEl = $('pages-container');
  if (pagesEl) pagesEl.innerHTML = '';
  const thumbsEl = $('thumbnails-container');
  if (thumbsEl) thumbsEl.innerHTML = '';
  const outlineEl = $('outline-container');
  if (outlineEl) outlineEl.innerHTML = '';
}

async function openPdfSource(source, displayName) {
  hideError();
  cleanupDocument();
  const epoch = state.renderEpoch;

  try {
    const loadingTask = pdfjsLib.getDocument(source);
    const pdfDoc = await loadingTask.promise;
    if (epoch !== state.renderEpoch) { pdfDoc.destroy(); return; }

    state.pdfDoc = pdfDoc;
    state.docName = displayName || 'Document.pdf';
    state.numPages = pdfDoc.numPages;
    state.currentPage = 1;

    document.body.classList.add('has-document');
    document.title = `${state.docName} — NoirPDF`;
    const titleEl = $('doc-title');
    if (titleEl) {
      titleEl.textContent = state.docName;
      titleEl.title = state.docName;
    }

    // Compute comfortable initial scale from page 1 (cap at 150% on wide monitors)
    const firstPage = await pdfDoc.getPage(1);
    const baseVp = firstPage.getViewport({ scale: 1 });
    state.scale = Math.min(1.5, computeFitWidthScale(baseVp.width));

    await buildPagePlaceholders(baseVp);
    setupObservers();
    updateNavUI();
    buildSidebarThumbnails();
    buildSidebarOutline();
    showToast(`Loaded ${state.docName} (${state.numPages} ${state.numPages === 1 ? 'page' : 'pages'})`, 'success');
  } catch (err) {
    console.error('[NoirPDF] Failed to load PDF:', err);
    const msg = err && err.name === 'PasswordException'
      ? 'This PDF is password-protected and cannot be opened.'
      : `Could not open PDF (${(err && err.message) || 'unknown error'}). If this is a remote link with CORS restrictions, download it and drop it here.`;
    showError(msg);
  }
}

async function openPdfFromUrl(url) {
  hideError();
  let name = 'document.pdf';
  try {
    const u = new URL(url, location.href);
    const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (seg) name = seg;
  } catch (e) { /* keep default */ }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.arrayBuffer();
    await openPdfSource({ data }, name);
  } catch (err) {
    console.warn('[NoirPDF] Direct fetch failed, trying PDF.js URL loader:', err);
    try {
      await openPdfSource({ url }, name);
    } catch (err2) {
      showError(`Cannot fetch "${name}" directly (blocked by server CORS or file permissions). Download the file and drag & drop it onto NoirPDF.`);
    }
  }
}

async function openPdfFromFile(file) {
  if (!file) return;
  if (file.type && file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    showError('Please choose a valid .pdf file.');
    return;
  }
  try {
    const data = await file.arrayBuffer();
    await openPdfSource({ data }, file.name);
  } catch (err) {
    showError(`Failed to read local file: ${(err && err.message) || err}`);
  }
}

async function loadSamplePdf() {
  const url = hasChromeRuntime ? chrome.runtime.getURL('assets/sample.pdf') : '../assets/sample.pdf';
  await openPdfFromUrl(url);
}

// ------------------------------------------------------------------ Page layout & rendering
function computeFitWidthScale(baseWidth) {
  const scrollEl = $('viewer-scroll');
  const avail = (scrollEl ? scrollEl.clientWidth : window.innerWidth) - 64;
  if (!avail || !baseWidth) return 1.25;
  return Math.max(MIN_SCALE, Math.min(2.2, Math.round((avail / baseWidth) * 20) / 20));
}

function computeFitPageScale(baseWidth, baseHeight) {
  const scrollEl = $('viewer-scroll');
  const availW = (scrollEl ? scrollEl.clientWidth : window.innerWidth) - 64;
  const availH = (scrollEl ? scrollEl.clientHeight : window.innerHeight) - 96;
  if (!availW || !availH || !baseWidth || !baseHeight) return 1.0;
  const s = Math.min(availW / baseWidth, availH / baseHeight);
  return Math.max(MIN_SCALE, Math.min(2.5, Math.round(s * 20) / 20));
}

async function buildPagePlaceholders(defaultBaseVp) {
  const container = $('pages-container');
  if (!container) return;
  container.innerHTML = '';

  const frag = document.createDocumentFragment();
  const estW = Math.round(defaultBaseVp.width * state.scale);
  const estH = Math.round(defaultBaseVp.height * state.scale);

  for (let n = 1; n <= state.numPages; n++) {
    const wrapper = document.createElement('div');
    wrapper.className = 'pdf-page-wrapper';
    wrapper.dataset.page = String(n);
    wrapper.style.width = `${estW}px`;
    wrapper.style.height = `${estH}px`;

    const canvas = document.createElement('canvas');
    canvas.className = 'pdf-canvas';
    const textLayer = document.createElement('div');
    textLayer.className = 'textLayer';

    wrapper.appendChild(canvas);
    wrapper.appendChild(textLayer);
    frag.appendChild(wrapper);

    state.slots.set(n, {
      pageNum: n,
      wrapper,
      canvas,
      textLayer,
      rawCanvas: null,
      imageRegions: [],
      renderedScale: 0,
      rendering: false,
      renderTask: null,
      baseViewport: n === 1 ? defaultBaseVp : null
    });
  }
  container.appendChild(frag);
}

function setupObservers() {
  const rootEl = $('viewer-scroll') || null;
  const ratios = new Map();

  renderObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const n = Number(entry.target.dataset.page);
          renderPage(n);
        }
      }
    },
    { root: rootEl, rootMargin: '600px 0px' }
  );

  pageObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const n = Number(entry.target.dataset.page);
        if (entry.isIntersecting) ratios.set(n, entry.intersectionRatio);
        else ratios.delete(n);
      }
      let bestPage = state.currentPage;
      let bestRatio = -1;
      for (const [p, r] of ratios.entries()) {
        if (r > bestRatio) { bestRatio = r; bestPage = p; }
      }
      if (bestRatio >= 0 && bestPage !== state.currentPage) {
        state.currentPage = bestPage;
        updateNavUI();
      }
    },
    { root: rootEl, threshold: [0.1, 0.25, 0.5, 0.75] }
  );

  for (const slot of state.slots.values()) {
    renderObserver.observe(slot.wrapper);
    pageObserver.observe(slot.wrapper);
  }
}

function touchCache(pageNum) {
  const idx = state.cacheOrder.indexOf(pageNum);
  if (idx !== -1) state.cacheOrder.splice(idx, 1);
  state.cacheOrder.push(pageNum);
  while (state.cacheOrder.length > MAX_RAW_CACHE) {
    const evict = state.cacheOrder.shift();
    if (Math.abs(evict - state.currentPage) <= 3) {
      state.cacheOrder.push(evict);
      break;
    }
    const slot = state.slots.get(evict);
    if (slot && slot.rawCanvas) {
      slot.rawCanvas.width = 0;
      slot.rawCanvas.height = 0;
      slot.rawCanvas = null;
      slot.renderedScale = 0;
    }
  }
}

function paintSlotFromRaw(slot) {
  if (!slot || !slot.rawCanvas || !slot.rawCanvas.width) return;
  const { canvas, rawCanvas } = slot;
  if (canvas.width !== rawCanvas.width || canvas.height !== rawCanvas.height) {
    canvas.width = rawCanvas.width;
    canvas.height = rawCanvas.height;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(rawCanvas, 0, 0);

  const showingOriginal = state.compareOriginal || state.comparePeek;
  if (!showingOriginal) {
    const theme = getTheme(state.settings.theme);
    applySmartDarkToCanvas(ctx, canvas.width, canvas.height, theme, state.settings, slot.imageRegions);
  }
}

async function renderPage(pageNum, force = false) {
  const slot = state.slots.get(pageNum);
  if (!slot || !state.pdfDoc) return;
  const targetScale = state.scale;
  if (!force && slot.renderedScale === targetScale && slot.rawCanvas) {
    paintSlotFromRaw(slot);
    return;
  }
  if (slot.rendering) {
    if (slot.renderTask) { try { slot.renderTask.cancel(); } catch (e) { /* ignore */ } }
  }

  const epoch = state.renderEpoch;
  slot.rendering = true;

  try {
    const page = await state.pdfDoc.getPage(pageNum);
    if (epoch !== state.renderEpoch) return;

    slot.baseViewport = page.getViewport({ scale: 1 });
    const cssVp = page.getViewport({ scale: targetScale });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderVp = page.getViewport({ scale: targetScale * dpr });

    slot.wrapper.style.width = `${Math.round(cssVp.width)}px`;
    slot.wrapper.style.height = `${Math.round(cssVp.height)}px`;

    const raw = slot.rawCanvas || document.createElement('canvas');
    raw.width = Math.ceil(renderVp.width);
    raw.height = Math.ceil(renderVp.height);
    const rctx = raw.getContext('2d', { willReadFrequently: true });
    rctx.fillStyle = '#ffffff';
    rctx.fillRect(0, 0, raw.width, raw.height);

    const task = page.render({ canvasContext: rctx, viewport: renderVp, background: 'rgb(255,255,255)' });
    slot.renderTask = task;
    await task.promise;
    if (epoch !== state.renderEpoch) return;

    slot.rawCanvas = raw;
    slot.renderedScale = targetScale;
    slot.canvas.style.width = `${Math.round(cssVp.width)}px`;
    slot.canvas.style.height = `${Math.round(cssVp.height)}px`;

    slot.imageRegions = await extractImageRegions(page, renderVp, pdfjsLib);
    if (epoch !== state.renderEpoch) return;

    paintSlotFromRaw(slot);
    touchCache(pageNum);
    await renderTextLayer(page, cssVp, slot.textLayer, pageNum);
  } catch (err) {
    if (err && err.name !== 'RenderingCancelledException') {
      console.warn(`[NoirPDF] Page ${pageNum} render error:`, err);
    }
  } finally {
    slot.rendering = false;
    slot.renderTask = null;
  }
}

async function renderTextLayer(page, viewport, layerEl, pageNum) {
  if (!layerEl) return;
  try {
    const content = await page.getTextContent();
    layerEl.innerHTML = '';
    layerEl.style.width = `${Math.round(viewport.width)}px`;
    layerEl.style.height = `${Math.round(viewport.height)}px`;

    const frag = document.createDocumentFragment();
    const toScale = [];
    for (const item of content.items) {
      if (!item.str) continue;
      const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
      const fontHeight = Math.hypot(tx[2], tx[3]);
      if (fontHeight < 1) continue;
      const angle = Math.atan2(tx[1], tx[0]);
      const span = document.createElement('span');
      span.dataset.raw = item.str;
      span.textContent = item.str;
      span.style.left = `${tx[4]}px`;
      span.style.top = `${tx[5] - fontHeight}px`;
      span.style.fontSize = `${fontHeight}px`;
      span.style.transformOrigin = '0 0';
      if (item.width > 0) {
        span.style.letterSpacing = '0px';
      }
      frag.appendChild(span);
      if (item.width > 0 && item.str.length > 1) {
        toScale.push({ span, targetW: item.width * viewport.scale, angle });
      } else if (Math.abs(angle) > 0.01) {
        span.style.transform = `rotate(${angle}rad)`;
      }
    }
    layerEl.appendChild(frag);

    // Calibrate horizontal glyph advance width to match rendered PDF canvas
    for (const { span, targetW, angle } of toScale) {
      const actualW = span.getBoundingClientRect().width;
      const transforms = [];
      if (Math.abs(angle) > 0.01) transforms.push(`rotate(${angle}rad)`);
      if (actualW > 0 && targetW > 0) {
        const sx = targetW / actualW;
        if (Math.abs(sx - 1) > 0.005) transforms.push(`scaleX(${sx.toFixed(4)})`);
      }
      if (transforms.length) span.style.transform = transforms.join(' ');
    }

    if (state.search.query) applySearchHighlightsToPage(pageNum);
  } catch (e) { /* text layer optional */ }
}

function repaintCachedPages() {
  for (const slot of state.slots.values()) {
    if (slot.rawCanvas) paintSlotFromRaw(slot);
  }
  repaintThumbnails();
}

function scheduleRepaint() {
  clearTimeout(recolorTimer);
  recolorTimer = setTimeout(repaintCachedPages, 24);
}

// ------------------------------------------------------------------ Zoom & Navigation
function scrollToPage(pageNum) {
  const n = Math.max(1, Math.min(state.numPages || 1, Number(pageNum) || 1));
  const slot = state.slots.get(n);
  if (!slot) return;
  state.currentPage = n;
  updateNavUI();
  slot.wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function setZoom(newScale) {
  if (!state.pdfDoc) return;
  const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(newScale * 100) / 100));
  if (Math.abs(clamped - state.scale) < 0.01) return;
  const anchorPage = state.currentPage;
  state.scale = clamped;
  updateNavUI();

  for (const slot of state.slots.values()) {
    const base = slot.baseViewport || state.slots.get(1)?.baseViewport;
    if (base) {
      slot.wrapper.style.width = `${Math.round(base.width * clamped)}px`;
      slot.wrapper.style.height = `${Math.round(base.height * clamped)}px`;
    }
    slot.renderedScale = 0;
  }

  // Re-render current + nearby pages immediately
  const start = Math.max(1, anchorPage - 2);
  const end = Math.min(state.numPages, anchorPage + 2);
  for (let p = start; p <= end; p++) renderPage(p, true);

  const anchorSlot = state.slots.get(anchorPage);
  if (anchorSlot) anchorSlot.wrapper.scrollIntoView({ behavior: 'instant', block: 'start' });
}

// ------------------------------------------------------------------ Sidebar: Thumbnails & Outline
const thumbRawCache = new Map();

async function buildSidebarThumbnails() {
  const container = $('thumbnails-container');
  if (!container || !state.pdfDoc) return;
  container.innerHTML = '';
  thumbRawCache.clear();
  const epoch = state.renderEpoch;

  for (let n = 1; n <= state.numPages; n++) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `thumb-item${n === state.currentPage ? ' active is-active' : ''}`;
    item.dataset.page = String(n);
    item.setAttribute('aria-label', `Go to page ${n}`);

    const c = document.createElement('canvas');
    c.className = 'thumb-canvas';
    const label = document.createElement('span');
    label.className = 'thumb-label';
    label.textContent = String(n);

    item.appendChild(c);
    item.appendChild(label);
    item.addEventListener('click', () => scrollToPage(n));
    container.appendChild(item);
  }

  // Render thumbnails sequentially without blocking main canvas
  for (let n = 1; n <= state.numPages; n++) {
    if (epoch !== state.renderEpoch || !state.pdfDoc) return;
    try {
      const page = await state.pdfDoc.getPage(n);
      if (epoch !== state.renderEpoch) return;
      const base = page.getViewport({ scale: 1 });
      const s = 148 / base.width;
      const vp = page.getViewport({ scale: s });
      const raw = document.createElement('canvas');
      raw.width = Math.ceil(vp.width);
      raw.height = Math.ceil(vp.height);
      const rctx = raw.getContext('2d', { willReadFrequently: true });
      rctx.fillStyle = '#ffffff';
      rctx.fillRect(0, 0, raw.width, raw.height);
      await page.render({ canvasContext: rctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
      if (epoch !== state.renderEpoch) return;

      const regions = await extractImageRegions(page, vp, pdfjsLib);
      thumbRawCache.set(n, { raw, regions });
      paintThumbnail(n);
      await new Promise((r) => setTimeout(r, 8));
    } catch (e) { /* ignore single thumb error */ }
  }
}

function paintThumbnail(pageNum) {
  const entry = thumbRawCache.get(pageNum);
  const item = document.querySelector(`#thumbnails-container .thumb-item[data-page="${pageNum}"] canvas`);
  if (!entry || !item) return;
  item.width = entry.raw.width;
  item.height = entry.raw.height;
  const ctx = item.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(entry.raw, 0, 0);
  if (!(state.compareOriginal || state.comparePeek)) {
    applySmartDarkToCanvas(ctx, item.width, item.height, getTheme(state.settings.theme), state.settings, entry.regions);
  }
}

function repaintThumbnails() {
  for (const n of thumbRawCache.keys()) paintThumbnail(n);
}

async function buildSidebarOutline() {
  const container = $('outline-container');
  if (!container || !state.pdfDoc) return;
  container.innerHTML = '';

  let outline = null;
  try { outline = await state.pdfDoc.getOutline(); } catch (e) { outline = null; }
  if (!outline || !outline.length) {
    const empty = document.createElement('div');
    empty.className = 'outline-empty';
    empty.textContent = 'No table of contents in this document.';
    container.appendChild(empty);
    return;
  }

  const renderList = (items, depth = 0) => {
    const ul = document.createElement('ul');
    ul.className = 'outline-list';
    for (const item of items) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'outline-item';
      btn.style.paddingLeft = `${12 + depth * 14}px`;
      btn.textContent = item.title || 'Untitled';
      btn.addEventListener('click', async () => {
        try {
          let dest = item.dest;
          if (typeof dest === 'string') dest = await state.pdfDoc.getDestination(dest);
          if (Array.isArray(dest) && dest[0]) {
            const idx = await state.pdfDoc.getPageIndex(dest[0]);
            scrollToPage(idx + 1);
          }
        } catch (e) { /* ignore broken dest */ }
      });
      li.appendChild(btn);
      if (item.items && item.items.length) li.appendChild(renderList(item.items, depth + 1));
      ul.appendChild(li);
    }
    return ul;
  };
  container.appendChild(renderList(outline));
}

function setSidebarTab(tabName) {
  state.sidebarTab = tabName;
  $$('[data-sidebar-tab]').forEach((btn) => {
    const active = btn.getAttribute('data-sidebar-tab') === tabName;
    btn.classList.toggle('active', active);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  const thumbs = $('thumbnails-container');
  const outline = $('outline-container');
  if (thumbs) {
    thumbs.hidden = tabName !== 'thumbnails';
    thumbs.classList.toggle('is-active', tabName === 'thumbnails');
  }
  if (outline) {
    outline.hidden = tabName !== 'outline';
    outline.classList.toggle('is-active', tabName === 'outline');
  }
}

// ------------------------------------------------------------------ Search
function clearSearchHighlights() {
  $$('.textLayer span').forEach((span) => {
    if (span.childElementCount > 0 && span.dataset.raw !== undefined) {
      span.textContent = span.dataset.raw;
    }
    span.classList.remove('noir-search-hit', 'noir-search-current');
  });
  state.search.query = '';
  state.search.matches = [];
  state.search.index = -1;
  const countEl = $('search-count');
  if (countEl) countEl.textContent = '0 / 0';
}

function applySearchHighlightsToPage(pageNum) {
  const slot = state.slots.get(pageNum);
  if (!slot || !slot.textLayer) return;
  const q = state.search.query.toLowerCase();
  const qLen = q.length;
  const spans = slot.textLayer.querySelectorAll('span');
  const activeMatch = state.search.matches[state.search.index];
  let pageOccIdx = 0;

  spans.forEach((span) => {
    const raw = span.dataset.raw !== undefined ? span.dataset.raw : span.textContent;
    if (span.dataset.raw === undefined) span.dataset.raw = raw;
    if (!qLen) {
      if (span.childElementCount > 0) span.textContent = raw;
      return;
    }
    const lower = raw.toLowerCase();
    let pos = lower.indexOf(q);
    if (pos === -1) {
      if (span.childElementCount > 0) span.textContent = raw;
      return;
    }
    const frag = document.createDocumentFragment();
    let last = 0;
    while (pos !== -1) {
      if (pos > last) frag.appendChild(document.createTextNode(raw.slice(last, pos)));
      const mark = document.createElement('mark');
      mark.className = 'noir-search-hit';
      if (activeMatch && activeMatch.pageNum === pageNum && activeMatch.occIdx === pageOccIdx) {
        mark.classList.add('noir-search-current');
      }
      mark.textContent = raw.slice(pos, pos + qLen);
      frag.appendChild(mark);
      pageOccIdx++;
      last = pos + qLen;
      pos = lower.indexOf(q, last);
    }
    if (last < raw.length) frag.appendChild(document.createTextNode(raw.slice(last)));
    span.textContent = '';
    span.appendChild(frag);
  });
}

async function runSearch(query) {
  const q = (query || '').trim();
  clearSearchHighlights();
  if (!q || !state.pdfDoc) return;

  state.search.query = q;
  const lower = q.toLowerCase();
  const qLen = lower.length;
  const matches = [];

  for (let n = 1; n <= state.numPages; n++) {
    let items = state.search.textCache.get(n);
    if (!items) {
      try {
        const page = await state.pdfDoc.getPage(n);
        const content = await page.getTextContent();
        items = content.items.map((it) => it.str || '');
        state.search.textCache.set(n, items);
      } catch (e) { items = []; }
    }
    let occIdx = 0;
    for (const str of items) {
      if (!str) continue;
      const sLow = str.toLowerCase();
      let pos = sLow.indexOf(lower);
      while (pos !== -1) {
        matches.push({ pageNum: n, occIdx });
        occIdx++;
        pos = sLow.indexOf(lower, pos + qLen);
      }
    }
  }

  state.search.matches = matches;
  state.search.index = matches.length ? 0 : -1;
  updateSearchCount();
  for (const slot of state.slots.values()) applySearchHighlightsToPage(slot.pageNum);
  if (matches.length) jumpToSearchMatch(0);
}

function updateSearchCount() {
  const el = $('search-count');
  if (!el) return;
  const total = state.search.matches.length;
  el.textContent = total ? `${state.search.index + 1} / ${total}` : '0 / 0';
}

async function jumpToSearchMatch(idx) {
  const total = state.search.matches.length;
  if (!total) return;
  state.search.index = ((idx % total) + total) % total;
  updateSearchCount();
  const match = state.search.matches[state.search.index];
  scrollToPage(match.pageNum);
  await renderPage(match.pageNum);
  for (const slot of state.slots.values()) applySearchHighlightsToPage(slot.pageNum);
  const currentEl = document.querySelector('.textLayer .noir-search-current');
  if (currentEl) currentEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ------------------------------------------------------------------ Reading Focus Ruler
function updateRulerPosition() {
  const ruler = $('reading-ruler');
  if (!ruler) return;
  ruler.style.height = `${state.rulerHeight}px`;
  ruler.style.top = `${Math.max(0, state.rulerY)}px`;
}

function toggleRuler(force) {
  state.rulerActive = typeof force === 'boolean' ? force : !state.rulerActive;
  document.body.classList.toggle('ruler-active', state.rulerActive);
  const btn = $('btn-ruler-toggle');
  if (btn) {
    btn.classList.toggle('active', state.rulerActive);
    btn.setAttribute('aria-pressed', String(state.rulerActive));
  }
  if (state.rulerActive) updateRulerPosition();
}

// ------------------------------------------------------------------ Export Dark PDF
async function startExport() {
  if (!state.pdfDoc) {
    showToast('Load a PDF first before exporting.', 'info');
    return;
  }
  if (state.exportAbort) return;
  const ac = new AbortController();
  state.exportAbort = ac;

  const fill = $('export-progress-fill');
  const text = $('export-progress-text');
  if (fill) fill.style.width = '0%';
  if (text) text.textContent = `Preparing ${state.numPages} pages…`;
  setModalOpen(true);

  try {
    const filename = await exportDarkPdf({
      pdfDoc: state.pdfDoc,
      docName: state.docName,
      settings: state.settings,
      signal: ac.signal,
      onProgress: (cur, total) => {
        const pct = total ? Math.round((cur / total) * 100) : 0;
        if (fill) fill.style.width = `${pct}%`;
        if (text) text.textContent = `Rendering page ${Math.min(cur + 1, total)} of ${total} (${pct}%)`;
      }
    });
    showToast(`Saved ${filename}`, 'success');
  } catch (err) {
    if (err && err.name === 'AbortError') {
      showToast('Export cancelled.', 'info');
    } else {
      console.error('[NoirPDF] Export error:', err);
      showError(`Export failed: ${(err && err.message) || err}`);
    }
  } finally {
    state.exportAbort = null;
    setModalOpen(false);
  }
}

// ------------------------------------------------------------------ Settings updates
async function updateViewerSettings(partial) {
  state.settings = await storageSet(partial);
  syncSettingsUI();
  scheduleRepaint();
}

// ------------------------------------------------------------------ Event wiring
function bindEvents() {
  const fileInput = $('file-input');
  const triggerPicker = () => fileInput && fileInput.click();

  $('btn-browse-file')?.addEventListener('click', (e) => { e.stopPropagation(); triggerPicker(); });
  $('btn-open-file')?.addEventListener('click', triggerPicker);
  $('dropzone')?.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    triggerPicker();
  });
  $('btn-load-sample')?.addEventListener('click', (e) => { e.stopPropagation(); loadSamplePdf(); });
  fileInput?.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) openPdfFromFile(f);
    e.target.value = '';
  });

  // Drag & Drop anywhere on window
  const overlay = $('drag-overlay');
  const setDragOverlay = (visible) => {
    if (!overlay) return;
    overlay.hidden = !visible;
    overlay.classList.toggle('visible', visible);
  };
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    setDragOverlay(true);
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) setDragOverlay(false);
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    setDragOverlay(false);
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) openPdfFromFile(f);
  });

  // Sidebar
  $('btn-sidebar-toggle')?.addEventListener('click', () => {
    const open = document.body.classList.toggle('sidebar-open');
    $('btn-sidebar-toggle')?.setAttribute('aria-pressed', String(open));
  });
  $$('[data-sidebar-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setSidebarTab(btn.getAttribute('data-sidebar-tab')));
  });

  // Page navigation
  $('btn-prev-page')?.addEventListener('click', () => scrollToPage(state.currentPage - 1));
  $('btn-next-page')?.addEventListener('click', () => scrollToPage(state.currentPage + 1));
  $('page-input')?.addEventListener('change', (e) => scrollToPage(Number(e.target.value)));
  $('page-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { scrollToPage(Number(e.target.value)); e.target.blur(); }
  });

  // Zoom
  $('btn-zoom-in')?.addEventListener('click', () => setZoom(state.scale + 0.15));
  $('btn-zoom-out')?.addEventListener('click', () => setZoom(state.scale - 0.15));
  $('btn-fit-width')?.addEventListener('click', () => {
    const base = state.slots.get(state.currentPage)?.baseViewport || state.slots.get(1)?.baseViewport;
    if (base) setZoom(computeFitWidthScale(base.width));
  });
  $('btn-fit-page')?.addEventListener('click', () => {
    const base = state.slots.get(state.currentPage)?.baseViewport || state.slots.get(1)?.baseViewport;
    if (base) setZoom(computeFitPageScale(base.width, base.height));
  });

  // Theme & Tune popover
  $('btn-theme-toggle')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const pop = $('theme-popover');
    setPopoverOpen(pop ? pop.hidden || !pop.classList.contains('open') : false);
  });
  document.addEventListener('click', (e) => {
    const pop = $('theme-popover');
    if (pop && !pop.hidden && !pop.contains(e.target) && !e.target.closest('#btn-theme-toggle')) {
      setPopoverOpen(false);
    }
  });

  $$('[data-theme-btn]').forEach((btn) => {
    btn.addEventListener('click', () => updateViewerSettings({ theme: btn.getAttribute('data-theme-btn') }));
  });
  $('viewer-smart-images')?.addEventListener('change', (e) => updateViewerSettings({ smartImages: e.target.checked }));
  $('viewer-brightness')?.addEventListener('input', (e) => updateViewerSettings({ brightness: Number(e.target.value) }));
  $('viewer-contrast')?.addEventListener('input', (e) => updateViewerSettings({ contrast: Number(e.target.value) }));
  $('viewer-warmth')?.addEventListener('input', (e) => updateViewerSettings({ warmth: Number(e.target.value) }));
  $('btn-viewer-reset')?.addEventListener('click', () => updateViewerSettings(resetTuning()));

  // Search
  $('btn-search-toggle')?.addEventListener('click', () => {
    const bar = $('search-bar');
    setSearchOpen(bar ? bar.hidden || !bar.classList.contains('open') : false);
  });
  $('btn-search-close')?.addEventListener('click', () => setSearchOpen(false));
  let searchDebounce = null;
  $('search-input')?.addEventListener('input', (e) => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => runSearch(e.target.value), 160);
  });
  $('search-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      jumpToSearchMatch(state.search.index + (e.shiftKey ? -1 : 1));
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
    }
  });
  $('btn-search-prev')?.addEventListener('click', () => jumpToSearchMatch(state.search.index - 1));
  $('btn-search-next')?.addEventListener('click', () => jumpToSearchMatch(state.search.index + 1));

  // Focus Ruler
  $('btn-ruler-toggle')?.addEventListener('click', () => toggleRuler());
  window.addEventListener('mousemove', (e) => {
    state.rulerY = e.clientY;
    if (state.rulerActive) updateRulerPosition();
  }, { passive: true });
  window.addEventListener('wheel', (e) => {
    if (state.rulerActive && e.shiftKey) {
      e.preventDefault();
      state.rulerHeight = Math.max(36, Math.min(180, state.rulerHeight + (e.deltaY < 0 ? 8 : -8)));
      updateRulerPosition();
    }
  }, { passive: false });

  // Compare Original toggle
  $('btn-compare-toggle')?.addEventListener('click', () => {
    state.compareOriginal = !state.compareOriginal;
    updateCompareUI();
    repaintCachedPages();
  });

  // Export
  $('btn-export-pdf')?.addEventListener('click', startExport);
  $('btn-export-cancel')?.addEventListener('click', () => state.exportAbort?.abort());

  // Error banner
  $('btn-error-dismiss')?.addEventListener('click', hideError);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const inInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      if (state.pdfDoc) { e.preventDefault(); setSearchOpen(true); }
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 'r') {
      e.preventDefault();
      toggleRuler();
      return;
    }
    if (e.key === 'Escape') {
      setPopoverOpen(false);
      setSearchOpen(false);
      if (state.rulerActive) toggleRuler(false);
      hideError();
      return;
    }
    if (inInput) return;

    const scrollEl = $('viewer-scroll');
    const key = e.key;
    if (key === 'j' || key === 'J') {
      scrollEl?.scrollBy({ top: Math.round(window.innerHeight * 0.35), behavior: 'smooth' });
    } else if (key === 'k' || key === 'K') {
      scrollEl?.scrollBy({ top: -Math.round(window.innerHeight * 0.35), behavior: 'smooth' });
    } else if (key === 'n' || key === 'N') {
      scrollToPage(state.currentPage + 1);
    } else if (key === 'p' || key === 'P') {
      scrollToPage(state.currentPage - 1);
    } else if (key === '+' || key === '=') {
      setZoom(state.scale + 0.15);
    } else if (key === '-' || key === '_') {
      setZoom(state.scale - 0.15);
    } else if (key === '0') {
      setZoom(1.0);
    } else if (key === 'f' || key === 'F') {
      const base = state.slots.get(state.currentPage)?.baseViewport || state.slots.get(1)?.baseViewport;
      if (base) setZoom(computeFitWidthScale(base.width));
    } else if (key === '[' && state.rulerActive) {
      state.rulerHeight = Math.max(36, state.rulerHeight - 8);
      updateRulerPosition();
    } else if (key === ']' && state.rulerActive) {
      state.rulerHeight = Math.min(180, state.rulerHeight + 8);
      updateRulerPosition();
    } else if ((key === ' ' || key === 'c' || key === 'C') && state.pdfDoc && !e.repeat) {
      if (key === ' ') e.preventDefault();
      state.comparePeek = true;
      updateCompareUI();
      repaintCachedPages();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (state.comparePeek && (e.key === ' ' || e.key === 'c' || e.key === 'C')) {
      state.comparePeek = false;
      updateCompareUI();
      repaintCachedPages();
    }
  });

  // Live sync from popup / storage
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === 'SETTINGS_UPDATED' && msg.settings) {
        state.settings = { ...state.settings, ...msg.settings };
        syncSettingsUI();
        scheduleRepaint();
      }
    });
  }
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.noirSettings && changes.noirSettings.newValue) {
        state.settings = { ...state.settings, ...changes.noirSettings.newValue };
        syncSettingsUI();
        scheduleRepaint();
      }
    });
  }
}

// ------------------------------------------------------------------ Boot
async function init() {
  state.settings = await storageGet();
  syncSettingsUI();
  setSidebarTab('thumbnails');
  setPopoverOpen(false);
  setSearchOpen(false);
  setModalOpen(false);
  hideError();
  bindEvents();

  const params = new URLSearchParams(location.search);
  const fileParam = params.get('file');
  if (fileParam) {
    await openPdfFromUrl(fileParam);
  }
}

init();
