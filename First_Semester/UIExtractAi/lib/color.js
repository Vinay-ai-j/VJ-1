// lib/color.js - Advanced color normalization, saturation scoring, tonal scale & WCAG math

let sharedColorCanvasCtx = null;
function getSharedCanvasCtx() {
  if (!sharedColorCanvasCtx && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    sharedColorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
  }
  return sharedColorCanvasCtx;
}

/**
 * Normalizes any CSS color string (hex, rgb, hsl, oklch, lab, display-p3, named colors)
 * into a standardized { r, g, b, a, hex, hsl, rgb, oklch, luminance, isDark, saturation } object.
 */
export function parseColor(colorStr) {
  if (!colorStr || typeof colorStr !== 'string') return null;
  const trimmed = colorStr.trim().toLowerCase();
  if (trimmed === 'transparent' || trimmed === 'inherit' || trimmed === 'initial' || trimmed === 'currentcolor') {
    return null;
  }

  // 1. Direct Hex parsing
  if (trimmed.startsWith('#')) {
    const hex = expandHex(trimmed);
    if (!hex) return null;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const a = hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1;
    return buildColorResult(r, g, b, a, trimmed);
  }

  // 2. RGB/RGBA parsing
  const rgbMatch = trimmed.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.%]+))?\s*\)$/);
  if (rgbMatch) {
    const r = Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[1]))));
    const g = Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[2]))));
    const b = Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[3]))));
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
      a = Math.min(1, Math.max(0, a));
    }
    return buildColorResult(r, g, b, a, trimmed);
  }

  // 3. OKLCH parsing
  const oklchMatch = trimmed.match(/^oklch\(\s*([\d.%]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.%]+))?\s*\)$/);
  if (oklchMatch) {
    let l = parseFloat(oklchMatch[1]);
    if (oklchMatch[1].endsWith('%')) l = l / 100;
    const c = parseFloat(oklchMatch[2]);
    const h = parseFloat(oklchMatch[3]);
    let a = 1;
    if (oklchMatch[4] !== undefined) {
      a = oklchMatch[4].endsWith('%') ? parseFloat(oklchMatch[4]) / 100 : parseFloat(oklchMatch[4]);
    }
    const rgb = oklchToRgb(l, c, h);
    return buildColorResult(rgb.r, rgb.g, rgb.b, a, trimmed);
  }

  // 4. Canvas offscreen fallback for named colors, lab, color(display-p3), hsl
  try {
    const ctx = getSharedCanvasCtx();
    if (ctx) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = trimmed;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, rawA] = ctx.getImageData(0, 0, 1, 1).data;
      const a = rawA / 255;
      return buildColorResult(r, g, b, a, trimmed);
    }
  } catch {
    // fallback
  }

  return null;
}

function expandHex(hex) {
  if (hex.length === 4) return '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  if (hex.length === 5) return '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3] + hex[4] + hex[4];
  if (hex.length === 7 || hex.length === 9) return hex;
  return null;
}

function buildColorResult(r, g, b, a = 1, rawStr = null) {
  const hex = rgbToHex(r, g, b, a);
  const hsl = rgbToHsl(r, g, b);
  const oklch = rgbToOklch(r, g, b);
  const lum = getRelativeLuminance(r, g, b);
  const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

  return {
    r,
    g,
    b,
    a: Math.round(a * 100) / 100,
    hex: hex.toUpperCase(),
    hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    rgb: a < 1 ? `rgba(${r}, ${g}, ${b}, ${Math.round(a * 100) / 100})` : `rgb(${r}, ${g}, ${b})`,
    oklch: `oklch(${oklch.l.toFixed(2)} ${oklch.c.toFixed(3)} ${oklch.h.toFixed(1)})`,
    raw: rawStr || hex,
    luminance: lum,
    isDark: lum < 0.2,
    saturation: sat
  };
}

export function rgbToHex(r, g, b, a = 1) {
  const toHex = (n) => Math.min(255, Math.max(0, Math.round(n))).toString(16).padStart(2, '0');
  let hex = '#' + toHex(r) + toHex(g) + toHex(b);
  if (a < 1) hex += toHex(Math.round(a * 255));
  return hex.toUpperCase();
}

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

export function generateTonalScale(baseHex) {
  const parsed = parseColor(baseHex);
  if (!parsed) return [];

  const hsl = rgbToHsl(parsed.r, parsed.g, parsed.b);
  const steps = [
    { step: 50, l: 96 },
    { step: 100, l: 90 },
    { step: 200, l: 80 },
    { step: 300, l: 70 },
    { step: 400, l: 60 },
    { step: 500, l: 50 },
    { step: 600, l: 40 },
    { step: 700, l: 32 },
    { step: 800, l: 24 },
    { step: 900, l: 16 },
    { step: 950, l: 10 }
  ];

  return steps.map(({ step, l }) => {
    const s = step === 50 || step === 100 ? Math.max(10, hsl.s * 0.7) : hsl.s;
    const hex = hslToHex(hsl.h, s, l);
    return {
      step,
      hex,
      isDark: l < 50
    };
  });
}

function oklchToRgb(l, c, h) {
  const hRad = (h * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const L = l_ * l_ * l_;
  const M = m_ * m_ * m_;
  const S = s_ * s_ * s_;

  let rLinear = +4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S;
  let gLinear = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S;
  let bLinear = -0.0041960863 * L - 0.7034186147 * M + 1.7076147010 * S;

  const srgb = (val) => {
    const clamped = Math.max(0, Math.min(1, val));
    return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };

  return {
    r: Math.round(srgb(rLinear) * 255),
    g: Math.round(srgb(gLinear) * 255),
    b: Math.round(srgb(bLinear) * 255)
  };
}

function rgbToOklch(r, g, b) {
  const linear = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const rL = linear(r);
  const gL = linear(g);
  const bL = linear(b);

  const l_ = Math.cbrt(0.4122214708 * rL + 0.5363325363 * gL + 0.0514459929 * bL);
  const m_ = Math.cbrt(0.2119034982 * rL + 0.6806995451 * gL + 0.1073969566 * bL);
  const s_ = Math.cbrt(0.0883024619 * rL + 0.2817188376 * gL + 0.6299787005 * bL);

  const l = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const ob = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

  const c = Math.sqrt(a * a + ob * ob);
  let h = (Math.atan2(ob, a) * 180) / Math.PI;
  if (h < 0) h += 360;

  return { l, c, h };
}

export function getRelativeLuminance(r, g, b) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

export function getContrastRatio(foreground, background) {
  const fg = typeof foreground === 'string' ? parseColor(foreground) : foreground;
  const bg = typeof background === 'string' ? parseColor(background) : background;
  if (!fg || !bg) return { ratio: 1, aa: false, aaa: false, aaLarge: false, scoreBadge: 'N/A' };

  const l1 = Math.max(fg.luminance, bg.luminance);
  const l2 = Math.min(fg.luminance, bg.luminance);
  const ratio = (l1 + 0.05) / (l2 + 0.05);
  const rounded = Math.round(ratio * 10) / 10;

  return {
    ratio: rounded,
    aa: rounded >= 4.5,
    aaa: rounded >= 7.0,
    aaLarge: rounded >= 3.0,
    scoreBadge: rounded >= 7.0 ? 'AAA' : rounded >= 4.5 ? 'AA' : rounded >= 3.0 ? 'AA Large' : 'Fail'
  };
}
