// NoirPDF smart canvas darkening engine.
// Maps white paper -> theme background, black ink -> theme text colour (smooth, halo-free,
// anti-aliased edges interpolate linearly between the two) and keeps colour photos /
// charts / diagrams natural.

const CHROMA_LOW = 48;   // <= 48: neutral paper / ink / dark navy text / subpixel AA -> pure LUT
const CHROMA_HIGH = 92;  // >= 92: vivid chart / diagram / graphic -> preserved colour

/**
 * @param {CanvasRenderingContext2D} ctx   canvas holding the ORIGINAL rendered page
 * @param {number} width  canvas pixel width
 * @param {number} height canvas pixel height
 * @param {object} themeObj  THEMES[id] (smartBgRgb, smartTextRgb)
 * @param {object} settings  { smartImages, brightness, contrast, warmth }
 * @param {Array<{x,y,w,h}>} [imageRegions] raster image rects in canvas pixels
 */
export function applySmartDarkToCanvas(ctx, width, height, themeObj, settings = {}, imageRegions = []) {
  if (!width || !height) return;
  const bg = (themeObj && themeObj.smartBgRgb) || [0, 0, 0];
  const tx = (themeObj && themeObj.smartTextRgb) || [244, 244, 245];
  const smart = settings.smartImages !== false;
  const bright = clampNum(settings.brightness, 70, 120, 100) / 100;
  const contr = clampNum(settings.contrast, 80, 130, 100) / 100;
  const warm = clampNum(settings.warmth, 0, 100, 0) / 100;
  const wR = 1 + warm * 0.1, wG = 1 - warm * 0.12, wB = 1 - warm * 0.4;

  // Final tone stage (brightness / contrast around the background / warmth), 0..255 clamp.
  const tone = (r, g, b, out, o, applyContrast = true) => {
    if (applyContrast && contr !== 1) {
      r = bg[0] + (r - bg[0]) * contr;
      g = bg[1] + (g - bg[1]) * contr;
      b = bg[2] + (b - bg[2]) * contr;
    }
    r *= bright * wR; g *= bright * wG; b *= bright * wB;
    out[o] = r < 0 ? 0 : r > 255 ? 255 : r;
    out[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    out[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  };

  // LUT for neutral pixels: index = luminance (0 ink .. 255 paper)
  const lut = new Uint8ClampedArray(256 * 3);
  const tmp = [0, 0, 0];
  for (let L = 0; L < 256; L++) {
    const t = L / 255;
    tone(tx[0] + (bg[0] - tx[0]) * t, tx[1] + (bg[1] - tx[1]) * t, tx[2] + (bg[2] - tx[2]) * t, tmp, 0, true);
    lut[L * 3] = tmp[0]; lut[L * 3 + 1] = tmp[1]; lut[L * 3 + 2] = tmp[2];
  }
  const lutLum = new Float32Array(256);
  for (let L = 0; L < 256; L++) lutLum[L] = 0.299 * lut[L * 3] + 0.587 * lut[L * 3 + 1] + 0.114 * lut[L * 3 + 2];

  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;

  // Region mask (1 = natural image pixel)
  let mask = null;
  if (smart && imageRegions && imageRegions.length) {
    mask = new Uint8Array(width * height);
    for (const r of imageRegions) {
      const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y));
      const x1 = Math.min(width, Math.ceil(r.x + r.w)), y1 = Math.min(height, Math.ceil(r.y + r.h));
      for (let y = y0; y < y1; y++) mask.fill(1, y * width + x0, y * width + x1);
    }
  }

  const px = [0, 0, 0];
  const n = width * height;
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];

    if (mask && mask[p]) {
      // Natural raster photo / figure pixel: only brightness & warmth
      tone(r, g, b, px, 0, false);
      d[i] = px[0]; d[i + 1] = px[1]; d[i + 2] = px[2];
      continue;
    }

    const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const chroma = mx - mn;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) | 0;
    const o = lum * 3;

    // Neutral paper, black/dark-navy text, or LCD subpixel AA fringes -> pure LUT ramp
    if (chroma <= CHROMA_LOW || (lum > 165 && chroma < 85)) {
      d[i] = lut[o]; d[i + 1] = lut[o + 1]; d[i + 2] = lut[o + 2];
    } else if (smart) {
      // Vivid vector art / chart bars / colored links: keep hue, lift dark colors to >= 165 lum
      let rr = r, gg = g, bb = b;
      if (lum < 120) {
        const target = 165 + (lum / 120) * 20;
        const k = lum < 1 ? 1 : target / lum;
        rr = lum < 1 ? 165 : r * k;
        gg = lum < 1 ? 165 : g * k;
        bb = lum < 1 ? 165 : b * k;
      }
      tone(rr, gg, bb, px, 0, true);
      if (chroma < CHROMA_HIGH) {
        // Smooth transition between LUT and preserved color to avoid speckles/edges
        const t = (chroma - CHROMA_LOW) / (CHROMA_HIGH - CHROMA_LOW);
        const inv = 1 - t;
        d[i] = lut[o] * inv + px[0] * t;
        d[i + 1] = lut[o + 1] * inv + px[1] * t;
        d[i + 2] = lut[o + 2] * inv + px[2] * t;
      } else {
        d[i] = px[0]; d[i + 1] = px[1]; d[i + 2] = px[2];
      }
    } else {
      // smartImages off: lightness-invert while preserving hue
      const lm = lutLum[lum];
      const k = lum < 1 ? 0 : lm / lum;
      if (k === 0) { d[i] = lut[0]; d[i + 1] = lut[1]; d[i + 2] = lut[2]; }
      else {
        const rr = r * k, gg = g * k, bb = b * k;
        d[i] = rr > 255 ? 255 : rr; d[i + 1] = gg > 255 ? 255 : gg; d[i + 2] = bb > 255 ? 255 : bb;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function clampNum(v, lo, hi, d) {
  v = Number(v);
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
}

// ---------------------------------------------------------------- image regions
const mul = (m1, m2) => [
  m1[0] * m2[0] + m1[2] * m2[1],
  m1[1] * m2[0] + m1[3] * m2[1],
  m1[0] * m2[2] + m1[2] * m2[3],
  m1[1] * m2[2] + m1[3] * m2[3],
  m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
  m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
];

/**
 * Walk the page operator list, tracking the CTM, and return bounding boxes (canvas pixels,
 * for the given viewport) of every raster image. Never throws: returns [] on failure.
 */
export async function extractImageRegions(page, viewport, pdfjsLib) {
  try {
    const OPS = pdfjsLib.OPS;
    const ops = await page.getOperatorList();
    const { fnArray, argsArray } = ops;
    const imageOps = new Set([
      OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageXObjectRepeat,
      OPS.paintJpegXObject
    ].filter((v) => v !== undefined));
    let ctm = [1, 0, 0, 1, 0, 0];
    const stack = [];
    const regions = [];
    const vt = viewport.transform;
    const pageArea = viewport.width * viewport.height;

    for (let i = 0; i < fnArray.length; i++) {
      const fn = fnArray[i];
      if (fn === OPS.save) stack.push(ctm);
      else if (fn === OPS.restore) { if (stack.length) ctm = stack.pop(); }
      else if (fn === OPS.transform) ctm = mul(ctm, argsArray[i]);
      else if (fn === OPS.paintFormXObjectBegin) {
        stack.push(ctm);
        if (argsArray[i] && argsArray[i][0]) ctm = mul(ctm, argsArray[i][0]);
      } else if (fn === OPS.paintFormXObjectEnd) { if (stack.length) ctm = stack.pop(); }
      else if (imageOps.has(fn)) {
        const m = mul(vt, ctm);
        const xs = [], ys = [];
        for (const [ux, uy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          xs.push(m[0] * ux + m[2] * uy + m[4]);
          ys.push(m[1] * ux + m[3] * uy + m[5]);
        }
        const x = Math.min(...xs), y = Math.min(...ys);
        const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
        if (w < 4 || h < 4) continue;
        // full-page scans are treated as page content so they still get darkened
        if (w * h > pageArea * 0.85) continue;
        regions.push({ x, y, w, h });
      }
    }
    return regions;
  } catch (e) {
    return [];
  }
}
