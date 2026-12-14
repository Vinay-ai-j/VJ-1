// NoirPDF shared config (ES module) — used by popup, viewer and service worker.
// NOTE: content/content.js is a classic script and carries an inlined copy of the
// theme/filter math below. Keep both in sync.

export const STORAGE_KEY = 'noirSettings';

export const DEFAULT_SETTINGS = {
  enabled: true,
  theme: 'oled', // 'oled' | 'obsidian' | 'slate' | 'amber' | 'contrast'
  smartImages: true,
  brightness: 100, // 70..120
  contrast: 100, // 80..130
  warmth: 0, // 0..100
  autoDarkenPdfs: true,
  autoOpenReader: false,
  rememberSite: true,
  sites: {} // { [hostname]: { enabled, theme?, ... } }
};

export const SLIDER_LIMITS = {
  brightness: { min: 70, max: 120, step: 5, def: 100 },
  contrast: { min: 80, max: 130, step: 5, def: 100 },
  warmth: { min: 0, max: 100, step: 5, def: 0 }
};

// fp = numeric filter parameters used by buildFilterString.
export const THEMES = {
  oled: {
    id: 'oled', name: 'Pure Black', shortName: 'OLED',
    bg: '#000000', surface: '#0A0A0C', text: '#F4F4F5', accent: '#10B981',
    baseFilter: 'invert(100%) hue-rotate(180deg) contrast(98%) brightness(95%)',
    fp: { invert: 100, hue: 180, sepia: 0, saturate: 100, contrast: 98, brightness: 95 },
    smartBgRgb: [0, 0, 0], smartTextRgb: [244, 244, 245]
  },
  obsidian: {
    id: 'obsidian', name: 'Obsidian Soft', shortName: 'Obsidian',
    bg: '#0D0E12', surface: '#161820', text: '#E4E4E7', accent: '#60A5FA',
    baseFilter: 'invert(93%) hue-rotate(180deg) contrast(90%) brightness(88%)',
    fp: { invert: 93, hue: 180, sepia: 0, saturate: 100, contrast: 90, brightness: 88 },
    smartBgRgb: [13, 14, 18], smartTextRgb: [228, 228, 231]
  },
  slate: {
    id: 'slate', name: 'Midnight Slate', shortName: 'Slate',
    bg: '#0F172A', surface: '#1E293B', text: '#E2E8F0', accent: '#38BDF8',
    baseFilter: 'invert(92%) sepia(20%) hue-rotate(190deg) contrast(94%) brightness(90%)',
    fp: { invert: 92, hue: 190, sepia: 20, saturate: 100, contrast: 94, brightness: 90 },
    smartBgRgb: [15, 23, 42], smartTextRgb: [226, 232, 240]
  },
  amber: {
    id: 'amber', name: 'Warm Amber', shortName: 'Amber',
    bg: '#14100C', surface: '#1F1914', text: '#FDE68A', accent: '#F59E0B',
    baseFilter: 'invert(90%) sepia(55%) hue-rotate(345deg) saturate(140%) contrast(92%) brightness(86%)',
    fp: { invert: 90, hue: 345, sepia: 55, saturate: 140, contrast: 92, brightness: 86 },
    smartBgRgb: [20, 16, 12], smartTextRgb: [253, 230, 138]
  },
  contrast: {
    id: 'contrast', name: 'High Contrast', shortName: 'Contrast',
    bg: '#000000', surface: '#121212', text: '#FFFFFF', accent: '#FACC15',
    baseFilter: 'invert(100%) contrast(125%) brightness(105%)',
    fp: { invert: 100, hue: 0, sepia: 0, saturate: 100, contrast: 125, brightness: 105 },
    smartBgRgb: [0, 0, 0], smartTextRgb: [255, 255, 255]
  }
};

export const THEME_IDS = Object.keys(THEMES);
export const THEME_LIST = THEME_IDS.map((id) => THEMES[id]);

export function getTheme(id) {
  return THEMES[id] || THEMES.oled;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+v) ? +v : lo));

export function sanitizeSettings(s) {
  const out = { ...DEFAULT_SETTINGS, ...(s || {}) };
  out.theme = THEMES[out.theme] ? out.theme : DEFAULT_SETTINGS.theme;
  out.brightness = clamp(out.brightness, 70, 120);
  out.contrast = clamp(out.contrast, 80, 130);
  out.warmth = clamp(out.warmth, 0, 100);
  out.sites = out.sites && typeof out.sites === 'object' ? out.sites : {};
  return out;
}

/**
 * Whole-page CSS filter for web documents / viewer:
 * theme base filter, scaled by the user's brightness & contrast sliders,
 * followed by a warmth (blue-light) stage.
 */
export function buildFilterString(settings) {
  const s = sanitizeSettings(settings);
  const fp = getTheme(s.theme).fp;
  const parts = [`invert(${fp.invert}%)`];
  if (fp.sepia) parts.push(`sepia(${fp.sepia}%)`);
  if (fp.hue) parts.push(`hue-rotate(${fp.hue}deg)`);
  if (fp.saturate !== 100) parts.push(`saturate(${fp.saturate}%)`);
  parts.push(`contrast(${round1((fp.contrast * s.contrast) / 100)}%)`);
  parts.push(`brightness(${round1((fp.brightness * s.brightness) / 100)}%)`);
  if (s.warmth > 0) {
    parts.push(`sepia(${round1(s.warmth * 0.55)}%)`);
    parts.push(`saturate(${round1(100 + s.warmth * 0.25)}%)`);
  }
  return parts.join(' ');
}

/** Counter filter that restores natural look of media inside an inverted page. */
export function buildCounterFilter(settings) {
  const s = sanitizeSettings(settings);
  const fp = getTheme(s.theme).fp;
  const parts = [`invert(${fp.invert}%)`];
  if (fp.hue) parts.push(`hue-rotate(${-fp.hue}deg)`);
  const b = (100 / ((fp.brightness * s.brightness) / 100)) * 100;
  parts.push(`brightness(${round1(b)}%)`);
  return parts.join(' ');
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

// ---------------------------------------------------------------- storage
const hasChromeStorage = () =>
  typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

export async function storageGet() {
  let raw;
  try {
    if (hasChromeStorage()) {
      const res = await chrome.storage.local.get(STORAGE_KEY);
      raw = res[STORAGE_KEY];
    } else {
      const t = localStorage.getItem(STORAGE_KEY);
      raw = t ? JSON.parse(t) : undefined;
    }
  } catch (e) {
    raw = undefined;
  }
  return sanitizeSettings(raw);
}

/** Merge `partial` into stored settings (sites merged one level deep) and persist. */
export async function storageSet(partial) {
  const cur = await storageGet();
  const next = { ...cur, ...(partial || {}) };
  if (partial && partial.sites) next.sites = { ...cur.sites, ...partial.sites };
  const clean = sanitizeSettings(next);
  try {
    if (hasChromeStorage()) await chrome.storage.local.set({ [STORAGE_KEY]: clean });
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch (e) {
    /* ignore quota / privacy errors */
  }
  return clean;
}

export function resetTuning() {
  return { brightness: 100, contrast: 100, warmth: 0 };
}
