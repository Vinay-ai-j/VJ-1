// NoirPDF exporter — renders every page with the active theme and assembles a standalone dark PDF.
import { PDFDocument } from '../lib/pdf-lib/pdf-lib.esm.min.js';
import * as pdfjsLib from '../lib/pdfjs/pdf.min.mjs';
import { applySmartDarkToCanvas, extractImageRegions } from './smart-invert.js';
import { getTheme } from '../shared/config.js';

const MAX_SIDE = 4096;

function canvasToJpegBytes(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject) : reject(new Error('Canvas encode failed'))),
      'image/jpeg',
      quality
    );
  });
}

export function exportFilename(docName, themeId) {
  const base = String(docName || 'document').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'document';
  return `${base}_NoirPDF_${themeId}.pdf`;
}

/**
 * @param {object} opts
 * @param {PDFDocumentProxy} opts.pdfDoc
 * @param {string} [opts.docName]   original file name
 * @param {object} opts.settings    { theme, smartImages, brightness, contrast, warmth }
 * @param {(current:number,total:number)=>void} [opts.onProgress]
 * @param {AbortSignal} [opts.signal]
 * @param {number} [opts.scale=2]
 * @returns {Promise<string>} downloaded filename
 */
export async function exportDarkPdf({ pdfDoc, docName, settings, onProgress, signal, scale = 2 }) {
  const theme = getTheme(settings.theme);
  const out = await PDFDocument.create();
  const total = pdfDoc.numPages;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const abortCheck = () => {
    if (signal && signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
  };

  for (let n = 1; n <= total; n++) {
    abortCheck();
    if (onProgress) onProgress(n - 1, total);
    const page = await pdfDoc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    let s = scale;
    const longest = Math.max(base.width, base.height) * s;
    if (longest > MAX_SIDE) s = (MAX_SIDE / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale: s });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, background: 'rgb(255,255,255)' }).promise;
    abortCheck();

    const regions = settings.smartImages !== false ? await extractImageRegions(page, viewport, pdfjsLib) : [];
    applySmartDarkToCanvas(ctx, canvas.width, canvas.height, theme, settings, regions);

    const bytes = await canvasToJpegBytes(canvas, 0.92);
    const jpg = await out.embedJpg(bytes);
    const outPage = out.addPage([base.width, base.height]);
    outPage.drawImage(jpg, { x: 0, y: 0, width: base.width, height: base.height });
    page.cleanup();
    if (onProgress) onProgress(n, total);
    await new Promise((r) => setTimeout(r, 0)); // keep UI responsive
  }
  abortCheck();

  out.setTitle(`${docName || 'Document'} (NoirPDF ${theme.name})`);
  out.setProducer('NoirPDF');
  const pdfBytes = await out.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const filename = exportFilename(docName, theme.id);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  canvas.width = canvas.height = 0;
  return filename;
}

export { exportDarkPdf as exportDarkModePDF };
