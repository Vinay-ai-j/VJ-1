import { DEFAULT_SETTINGS, THEMES, storageGet, storageSet } from '../shared/config.js';
import {
  initPopupHeroField,
  initSpotlights,
  initTactileButtons,
  initSlidingIndicator,
  initRangeEnhancements,
  syncRangeTrack,
  animateNumberOutput
} from '../shared/fx.js';

const $ = (id) => document.getElementById(id);

const els = {
  body: document.body,
  hero: $('hero'),
  heroFx: $('hero-fx'),
  powerToggle: $('power-toggle'),
  statusTitle: $('status-title'),
  statusSub: $('status-sub'),
  ctxBadge: $('ctx-badge'),
  ctxHost: $('ctx-host'),
  themeName: $('theme-name'),
  swatchesWrap: document.querySelector('.swatches'),
  swatches: Array.from(document.querySelectorAll('.swatch[data-theme]')),
  bannerWebPdf: $('banner-web-pdf'),
  bannerFile: $('banner-file'),
  bannerRestricted: $('banner-restricted'),
  btnEnableFile: $('btn-enable-file'),
  btnDropReader: $('btn-drop-reader'),
  btnRestrictedReader: $('btn-restricted-reader'),
  btnReaderIcon: $('btn-reader-icon'),
  btnOpenReader: $('btn-open-reader'),
  optSmartImages: $('opt-smart-images'),
  optAutoDarken: $('opt-auto-darken'),
  optAutoReader: $('opt-auto-reader'),
  optRemember: $('opt-remember'),
  rememberSub: $('remember-sub'),
  drawer: $('drawer'),
  drawerToggle: $('drawer-toggle'),
  drawerDirty: $('drawer-dirty'),
  rngBrightness: $('rng-brightness'),
  rngContrast: $('rng-contrast'),
  rngWarmth: $('rng-warmth'),
  valBrightness: $('val-brightness'),
  valContrast: $('val-contrast'),
  valWarmth: $('val-warmth'),
  btnReset: $('btn-reset'),
  toast: $('toast')
};

const hasExtRuntime = () => typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.sendMessage === 'function';

const state = {
  tabId: null,
  url: '',
  hostname: '',
  isPdf: false,
  isLocalFile: false,
  isRestricted: false,
  fileAccessAllowed: true,
  tabEnabled: true,
  settings: { ...DEFAULT_SETTINGS }
};

let toastTimer = null;
let sliderTimer = null;
let heroField = null;

function sendBg(msg) {
  if (!hasExtRuntime()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(msg, (res) => {
        if (chrome.runtime.lastError) resolve(null);
        else resolve(res || null);
      });
    } catch {
      resolve(null);
    }
  });
}

function showToast(text) {
  els.toast.textContent = text;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2100);
}

function classifyContext() {
  const host = state.hostname || '';
  if (state.isPdf) return 'PDF';
  if (/docs\.google\.com|notion\.so|notion\.site|arxiv\.org|overleaf\.com/i.test(host)) return 'Doc';
  return 'Web';
}

function displayLabel() {
  if (state.isRestricted) return 'Chrome system page';
  if (state.isLocalFile) {
    try {
      const p = decodeURIComponent(new URL(state.url).pathname);
      const name = p.split('/').filter(Boolean).pop();
      return name || 'Local PDF file';
    } catch {
      return 'Local PDF file';
    }
  }
  if (state.hostname) return state.hostname;
  return hasExtRuntime() ? 'Active tab' : 'Preview mode';
}

function renderHero() {
  const unavailable = state.isRestricted || (state.isLocalFile && !state.fileAccessAllowed);
  const active = !unavailable && !!state.tabEnabled;
  const theme = THEMES[state.settings.theme] || THEMES.oled;

  els.body.setAttribute('data-theme', theme.id);
  els.body.classList.toggle('is-on', active);
  els.body.classList.toggle('is-unavailable', unavailable);
  els.powerToggle.disabled = unavailable;
  els.powerToggle.setAttribute('aria-checked', active ? 'true' : 'false');

  const kind = classifyContext();
  els.ctxBadge.textContent = kind;
  els.ctxBadge.dataset.kind = kind.toUpperCase();

  const hostText = displayLabel();
  els.ctxHost.textContent = hostText;
  els.ctxHost.title = state.url || hostText;

  if (state.isRestricted) {
    els.statusTitle.textContent = 'Protected page';
    els.statusSub.textContent = 'Use NoirPDF Reader for local or web PDFs';
  } else if (state.isLocalFile && !state.fileAccessAllowed) {
    els.statusTitle.textContent = 'File access needed';
    els.statusSub.textContent = 'Allow file URLs or drop PDF into Reader';
  } else if (active) {
    els.statusTitle.textContent = theme.id === 'oled' ? 'Pure Black Active' : `${theme.name} Active`;
    els.statusSub.textContent = state.isPdf
      ? 'Zero-glare dark mode on this device'
      : 'Dark document mode with smart contrast';
  } else {
    els.statusTitle.textContent = 'Original Light Mode';
    els.statusSub.textContent = 'Press the switch or Alt+Shift+D';
  }

  const showFileBanner = state.isLocalFile && !state.fileAccessAllowed;
  const showRestrictedBanner = state.isRestricted;
  const showWebPdfBanner = state.isPdf && !showFileBanner && !showRestrictedBanner;

  els.bannerFile.hidden = !showFileBanner;
  els.bannerRestricted.hidden = !showRestrictedBanner;
  els.bannerWebPdf.hidden = !showWebPdfBanner;

  if (state.hostname) {
    els.rememberSub.textContent = `Save preference for ${state.hostname}`;
  } else if (state.isLocalFile) {
    els.rememberSub.textContent = 'Save preference for local files';
  } else {
    els.rememberSub.textContent = 'Keep your choice per domain';
  }

  heroField?.redraw();
}

function renderSettings() {
  const s = state.settings;
  const theme = THEMES[s.theme] || THEMES.oled;
  els.body.setAttribute('data-theme', theme.id);
  els.themeName.textContent = theme.name;

  for (const btn of els.swatches) {
    const selected = btn.dataset.theme === theme.id;
    btn.setAttribute('aria-checked', selected ? 'true' : 'false');
  }

  els.optSmartImages.checked = !!s.smartImages;
  els.optAutoDarken.checked = !!s.autoDarkenPdfs;
  els.optAutoReader.checked = !!s.autoOpenReader;
  els.optRemember.checked = !!s.rememberSite;

  els.rngBrightness.value = String(s.brightness);
  els.rngContrast.value = String(s.contrast);
  els.rngWarmth.value = String(s.warmth);

  els.valBrightness.textContent = `${s.brightness}%`;
  els.valContrast.textContent = `${s.contrast}%`;
  els.valWarmth.textContent = `${s.warmth}%`;

  syncRangeTrack(els.rngBrightness);
  syncRangeTrack(els.rngContrast);
  syncRangeTrack(els.rngWarmth);

  const isTuned = s.brightness !== 100 || s.contrast !== 100 || s.warmth !== 0;
  els.drawerDirty.hidden = !isTuned;
}

function renderAll() {
  renderSettings();
  renderHero();
}

async function persistSettings(partial) {
  state.settings = { ...state.settings, ...partial };
  renderAll();
  if (hasExtRuntime()) {
    const res = await sendBg({ type: 'UPDATE_SETTINGS', settings: partial, tabId: state.tabId });
    if (res && res.settings) {
      state.settings = res.settings;
      renderAll();
    }
  } else {
    state.settings = await storageSet(partial);
  }
}

function scheduleSliderCommit() {
  clearTimeout(sliderTimer);
  sliderTimer = setTimeout(() => {
    persistSettings({
      brightness: Number(els.rngBrightness.value),
      contrast: Number(els.rngContrast.value),
      warmth: Number(els.rngWarmth.value)
    });
  }, 55);
}

async function handlePowerToggle() {
  if (els.powerToggle.disabled) return;
  const next = !state.tabEnabled;
  state.tabEnabled = next;
  heroField?.pulse();
  if (next) {
    els.powerToggle.classList.remove('pulse');
    void els.powerToggle.offsetWidth;
    els.powerToggle.classList.add('pulse');
  }
  renderHero();

  if (hasExtRuntime()) {
    const res = await sendBg({ type: 'TOGGLE_TAB', value: next, tabId: state.tabId });
    if (res && res.ok) {
      state.tabEnabled = !!res.tabEnabled;
      if (res.settings) state.settings = res.settings;
      renderAll();
    } else if (res && res.error === 'file-access') {
      state.fileAccessAllowed = false;
      state.tabEnabled = false;
      renderHero();
    } else if (res && res.error) {
      state.tabEnabled = !next;
      renderHero();
      showToast('Could not style this tab. Open in Reader instead.');
    }
  }
}

async function launchReader(forceEmpty = false) {
  if (hasExtRuntime()) {
    if (forceEmpty) {
      const url = chrome.runtime.getURL('viewer/viewer.html');
      await chrome.tabs.create({ url });
    } else {
      await sendBg({ type: 'OPEN_READER', tabId: state.tabId });
    }
    window.close();
  } else {
    window.open('../viewer/viewer.html', '_blank', 'noopener');
  }
}

function bindEvents() {
  els.powerToggle.addEventListener('click', handlePowerToggle);

  for (const btn of els.swatches) {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      if (!THEMES[theme] || state.settings.theme === theme) return;
      heroField?.pulse();
      persistSettings({ theme });
    });
  }

  els.optSmartImages.addEventListener('change', () => {
    persistSettings({ smartImages: els.optSmartImages.checked });
  });
  els.optAutoDarken.addEventListener('change', () => {
    persistSettings({ autoDarkenPdfs: els.optAutoDarken.checked });
  });
  els.optAutoReader.addEventListener('change', () => {
    persistSettings({ autoOpenReader: els.optAutoReader.checked });
  });
  els.optRemember.addEventListener('change', () => {
    persistSettings({ rememberSite: els.optRemember.checked });
  });

  els.drawerToggle.addEventListener('click', () => {
    const open = !els.drawer.classList.contains('open');
    els.drawer.classList.toggle('open', open);
    els.drawerToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  const onSliderInput = (input, out) => {
    out.textContent = `${input.value}%`;
    syncRangeTrack(input);
    const dirty =
      Number(els.rngBrightness.value) !== 100 ||
      Number(els.rngContrast.value) !== 100 ||
      Number(els.rngWarmth.value) !== 0;
    els.drawerDirty.hidden = !dirty;
    scheduleSliderCommit();
  };

  els.rngBrightness.addEventListener('input', () => onSliderInput(els.rngBrightness, els.valBrightness));
  els.rngContrast.addEventListener('input', () => onSliderInput(els.rngContrast, els.valContrast));
  els.rngWarmth.addEventListener('input', () => onSliderInput(els.rngWarmth, els.valWarmth));

  els.btnReset.addEventListener('click', () => {
    const fromB = Number(els.rngBrightness.value);
    const fromC = Number(els.rngContrast.value);
    const fromW = Number(els.rngWarmth.value);
    persistSettings({ brightness: 100, contrast: 100, warmth: 0 });
    animateNumberOutput(els.valBrightness, fromB, 100);
    animateNumberOutput(els.valContrast, fromC, 100);
    animateNumberOutput(els.valWarmth, fromW, 0);
    showToast('Fine-tune reset to defaults');
  });

  els.bannerWebPdf.addEventListener('click', () => launchReader(false));
  els.btnReaderIcon.addEventListener('click', () => launchReader(false));
  els.btnOpenReader.addEventListener('click', () => launchReader(false));
  els.btnDropReader.addEventListener('click', () => launchReader(true));
  els.btnRestrictedReader.addEventListener('click', () => launchReader(true));

  els.btnEnableFile.addEventListener('click', async () => {
    if (hasExtRuntime()) {
      await sendBg({ type: 'OPEN_EXTENSION_SETTINGS' });
      window.close();
    }
  });
}

async function init() {
  bindEvents();
  heroField = initPopupHeroField(els.heroFx, els.hero);
  initSpotlights('.fx-spotlight');
  initTactileButtons('.fx-btn, .icon-btn');
  initRangeEnhancements(document);
  if (els.swatchesWrap) {
    initSlidingIndicator(els.swatchesWrap, '.swatch[data-theme]');
  }

  if (hasExtRuntime()) {
    const res = await sendBg({ type: 'GET_TAB_STATE' });
    if (res) {
      state.tabId = res.tabId ?? null;
      state.url = res.url || '';
      state.hostname = res.hostname || '';
      state.isPdf = !!res.isPdf;
      state.isLocalFile = !!res.isLocalFile;
      state.isRestricted = !!res.isRestricted;
      state.fileAccessAllowed = res.fileAccessAllowed !== false;
      state.tabEnabled = !!res.tabEnabled;
      if (res.settings) state.settings = res.settings;
    } else {
      state.settings = await storageGet();
    }
  } else {
    state.settings = await storageGet();
    state.hostname = 'arxiv.org';
    state.isPdf = true;
    state.tabEnabled = true;
  }

  renderAll();
  requestAnimationFrame(() => els.body.classList.remove('is-loading'));
}

init();
