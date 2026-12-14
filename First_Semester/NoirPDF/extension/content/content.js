/* NoirPDF content script — runs at document_start (classic script, no imports).
 * Theme / filter math is an inlined copy of shared/config.js. Keep in sync. */
(() => {
  'use strict';
  if (window.__noirPdfLoaded) return;
  window.__noirPdfLoaded = true;
  if (location.protocol === 'chrome-extension:' || location.protocol === 'chrome:') return;

  const KEY = 'noirSettings';
  const FP = {
    oled: { invert: 100, hue: 180, sepia: 0, saturate: 100, contrast: 98, brightness: 95, bg: '#000000', text: '#F4F4F5' },
    obsidian: { invert: 93, hue: 180, sepia: 0, saturate: 100, contrast: 90, brightness: 88, bg: '#0D0E12', text: '#E4E4E7' },
    slate: { invert: 92, hue: 190, sepia: 20, saturate: 100, contrast: 94, brightness: 90, bg: '#0F172A', text: '#E2E8F0' },
    amber: { invert: 90, hue: 345, sepia: 55, saturate: 140, contrast: 92, brightness: 86, bg: '#14100C', text: '#FDE68A' },
    contrast: { invert: 100, hue: 0, sepia: 0, saturate: 100, contrast: 125, brightness: 105, bg: '#000000', text: '#FFFFFF' }
  };
  const DEFAULTS = {
    enabled: true, theme: 'oled', smartImages: true, brightness: 100, contrast: 100, warmth: 0,
    autoDarkenPdfs: true, autoOpenReader: false, rememberSite: true, sites: {}
  };
  const r1 = (n) => Math.round(n * 10) / 10;
  const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);

  function norm(s) {
    const o = Object.assign({}, DEFAULTS, s || {});
    if (!FP[o.theme]) o.theme = 'oled';
    o.brightness = num(o.brightness, 70, 120, 100);
    o.contrast = num(o.contrast, 80, 130, 100);
    o.warmth = num(o.warmth, 0, 100, 0);
    if (!o.sites || typeof o.sites !== 'object') o.sites = {};
    return o;
  }
  function filterString(s) {
    const fp = FP[s.theme];
    const p = [`invert(${fp.invert}%)`];
    if (fp.sepia) p.push(`sepia(${fp.sepia}%)`);
    if (fp.hue) p.push(`hue-rotate(${fp.hue}deg)`);
    if (fp.saturate !== 100) p.push(`saturate(${fp.saturate}%)`);
    p.push(`contrast(${r1((fp.contrast * s.contrast) / 100)}%)`);
    p.push(`brightness(${r1((fp.brightness * s.brightness) / 100)}%)`);
    if (s.warmth > 0) {
      p.push(`sepia(${r1(s.warmth * 0.55)}%)`);
      p.push(`saturate(${r1(100 + s.warmth * 0.25)}%)`);
    }
    return p.join(' ');
  }
  function counterFilter(s) {
    const fp = FP[s.theme];
    const p = [`invert(${fp.invert}%)`];
    if (fp.hue) p.push(`hue-rotate(${-fp.hue}deg)`);
    p.push(`brightness(${r1((100 / ((fp.brightness * s.brightness) / 100)) * 100)}%)`);
    return p.join(' ');
  }

  // ---------------------------------------------------------- detection
  function isNativePdf() {
    try {
      if (document.contentType === 'application/pdf') return true;
      if (document.querySelector && document.querySelector('embed[type="application/pdf"]')) return true;
      if (/\.pdf$/i.test(location.pathname) && !document.querySelector('p, h1, h2, article, main')) return true;
    } catch (e) { /* ignore */ }
    return false;
  }
  const hostKey = () => location.hostname || 'localfile';

  function effective(s) {
    const site = s.sites[hostKey()] || {};
    return Object.assign({}, s, site.theme ? { theme: FP[site.theme] ? site.theme : s.theme } : {});
  }
  function shouldBeActive(s) {
    const site = s.sites[hostKey()];
    if (isNativePdf()) {
      if (site && site.enabled === true) return true;
      if (site && site.enabled === false) return false;
      return !!(s.enabled && s.autoDarkenPdfs);
    }
    return !!(site && site.enabled === true);
  }

  // ---------------------------------------------------------- appliers
  const root = () => document.documentElement;
  function ensure(id, tag) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement(tag || 'div');
      el.id = id;
      (root() || document).appendChild(el);
    }
    return el;
  }
  function remove(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  const BLEND = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
  function applyPdfOverlay(s) {
    const fp = FP[s.theme];
    ensure('noir-pdf-base', 'style').textContent =
      `html,body{background:${fp.bg}!important}` +
      `#noir-pdf-overlay,#noir-pdf-multiply,#noir-pdf-lighten,#noir-pdf-tune{display:block!important}`;
    // 1) difference vs white: white paper -> black, black ink -> white
    const o = ensure('noir-pdf-overlay');
    o.style.cssText = BLEND + 'mix-blend-mode:difference;background:#fff;';
    // 2) text tint (multiply white ink by theme text colour)
    if (s.theme !== 'oled' && s.theme !== 'contrast') {
      ensure('noir-pdf-multiply').style.cssText = BLEND + `mix-blend-mode:multiply;background:${fp.text};`;
      ensure('noir-pdf-lighten').style.cssText = BLEND + `mix-blend-mode:lighten;background:${fp.bg};`;
    } else { remove('noir-pdf-multiply'); remove('noir-pdf-lighten'); }
    // 3) brightness / contrast / warmth via backdrop-filter
    const parts = [];
    if (s.brightness !== 100) parts.push(`brightness(${s.brightness}%)`);
    if (s.contrast !== 100) parts.push(`contrast(${s.contrast}%)`);
    if (s.warmth > 0) parts.push(`sepia(${r1(s.warmth * 0.6)}%)`, `saturate(${r1(100 + s.warmth * 0.3)}%)`);
    if (parts.length) {
      const f = parts.join(' ');
      ensure('noir-pdf-tune').style.cssText = BLEND + `backdrop-filter:${f};-webkit-backdrop-filter:${f};`;
    } else remove('noir-pdf-tune');
  }
  function removePdfOverlay() {
    ['noir-pdf-overlay', 'noir-pdf-multiply', 'noir-pdf-lighten', 'noir-pdf-tune', 'noir-pdf-base'].forEach(remove);
  }

  function tagLargeSvgs() {
    if (!document.querySelectorAll) return;
    document.querySelectorAll('svg').forEach((svg) => {
      const rect = svg.getBoundingClientRect ? svg.getBoundingClientRect() : null;
      const w = (rect && rect.width) || parseFloat(svg.getAttribute('width')) || 0;
      const h = (rect && rect.height) || parseFloat(svg.getAttribute('height')) || 0;
      if (w > 64 && h > 48) svg.setAttribute('data-noir-figure', '1');
      else svg.removeAttribute('data-noir-figure');
    });
  }
  function clearLargeSvgs() {
    if (!document.querySelectorAll) return;
    document.querySelectorAll('svg[data-noir-figure]').forEach((svg) => svg.removeAttribute('data-noir-figure'));
  }

  function applyWeb(s) {
    const fp = FP[s.theme];
    const r = root();
    if (!r) return;
    r.classList.add('noir-dark-theme');
    r.classList.toggle('noir-smart-images', !!s.smartImages);
    r.setAttribute('data-noir-theme', s.theme);
    const css =
      `html.noir-dark-theme{filter:${filterString(s)}!important;background-color:#fff!important;` +
      `--noir-counter:${counterFilter(s)};--noir-bg:${fp.bg};--noir-text:${fp.text};min-height:100%}`;
    ensure('noir-dark-style', 'style').textContent = css;
    if (!document.getElementById('noir-dark-base') && chrome.runtime && chrome.runtime.getURL) {
      const l = document.createElement('link');
      l.id = 'noir-dark-base';
      l.rel = 'stylesheet';
      l.href = chrome.runtime.getURL('content/universal-dark.css');
      (document.head || r).appendChild(l);
    }
    if (s.smartImages) tagLargeSvgs();
    else clearLargeSvgs();
  }
  function removeWeb() {
    const r = root();
    if (r) {
      r.classList.remove('noir-dark-theme', 'noir-smart-images');
      r.removeAttribute('data-noir-theme');
    }
    clearLargeSvgs();
    remove('noir-dark-style');
    remove('noir-dark-base');
  }

  // ---------------------------------------------------------- state
  let active = false;
  let current = norm();
  let locked = false; // tab-level override from a message

  function apply(s) {
    const eff = effective(s);
    if (isNativePdf()) { removeWeb(); applyPdfOverlay(eff); } else { removePdfOverlay(); applyWeb(eff); }
    active = true;
  }
  function clear() {
    removePdfOverlay();
    removeWeb();
    active = false;
  }
  function evaluate() {
    if (!locked) { if (shouldBeActive(current)) apply(current); else if (active) clear(); }
    else if (active) apply(current);
  }

  // Webs re-attach if a framework wipes <html> children / head later.
  document.addEventListener('DOMContentLoaded', () => { if (active) apply(current); }, { once: true });

  try {
    chrome.storage.local.get(KEY, (res) => {
      current = norm(res && res[KEY]);
      evaluate();
    });
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area === 'local' && ch[KEY]) {
        current = norm(ch[KEY].newValue);
        evaluate();
      }
    });
  } catch (e) { /* extension context invalidated */ }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg.type !== 'string') return;
    switch (msg.type) {
      case 'APPLY_NOIR':
        if (msg.settings) current = norm(msg.settings);
        locked = true;
        apply(current);
        sendResponse({ ok: true, active: true, isPdf: isNativePdf() });
        break;
      case 'REMOVE_NOIR':
        locked = true;
        clear();
        sendResponse({ ok: true, active: false, isPdf: isNativePdf() });
        break;
      case 'PING_NOIR':
        sendResponse({ ok: true, active, isPdf: isNativePdf(), hostname: hostKey() });
        break;
    }
    return false;
  });
})();
