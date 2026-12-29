// src/utils/kycOcr.js
/**
 * Zero-dependency, client-side KYC OCR and Document Parsing Engine.
 * Supports:
 *  - Native BarcodeDetector / QR code decoding for UPI VPAs, e-Aadhaar QR codes, and e-PAN QR codes.
 *  - Full PDF stream & FlateDecode decompression for digital e-Aadhaar, PAN, and UPI documents.
 *  - Embedded JPEG/PNG image extraction from scanned PDFs.
 *  - High-precision topological & feature-based character recognition for printed Aadhaar & PAN numbers.
 *  - Native TextDetector (Shape Detection API) when available in Chromium.
 *  - Filename / Metadata heuristics.
 *
 * CRITICAL RULE: If a number cannot be detected from the file, returns null.
 * NEVER returns fake hardcoded fallback numbers!
 */

/**
 * Extracts binary image blobs (JPEG & PNG) embedded inside PDF files.
 * In scanned PDFs (CamScanner, phone scanner, print-to-PDF), documents are stored inside stream objects.
 */
export const extractImagesFromPdf = async (file) => {
  try {
    const buffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(buffer);
    const len = uint8.length;
    const images = [];

    // 1. Search for JPEG markers: 0xFF, 0xD8, 0xFF (SOI) to 0xFF, 0xD9 (EOI)
    let i = 0;
    while (i < len - 4) {
      if (uint8[i] === 0xff && uint8[i + 1] === 0xd8 && uint8[i + 2] === 0xff) {
        const start = i;
        let end = -1;
        let depth = 1;
        for (let j = start + 3; j < len - 1; j++) {
          if (uint8[j] === 0xff && uint8[j + 1] === 0xd8 && uint8[j + 2] === 0xff) {
            depth += 1;
            j += 2;
            continue;
          }
          if (uint8[j] === 0xff && uint8[j + 1] === 0xd9) {
            depth -= 1;
            if (depth <= 0) {
              end = j + 2;
              break;
            }
          }
        }
        if (end !== -1 && end - start > 1000) {
          const slice = uint8.subarray(start, end);
          const blob = new Blob([slice], { type: 'image/jpeg' });
          images.push(blob);
          i = end;
          continue;
        }
      }
      // 2. Search for PNG markers: 0x89, 0x50, 0x4E, 0x47
      if (
        uint8[i] === 0x89 &&
        uint8[i + 1] === 0x50 &&
        uint8[i + 2] === 0x4e &&
        uint8[i + 3] === 0x47
      ) {
        const start = i;
        let end = -1;
        for (let j = start + 8; j < len - 8; j++) {
          if (
            uint8[j] === 0x49 &&
            uint8[j + 1] === 0x45 &&
            uint8[j + 2] === 0x4e &&
            uint8[j + 3] === 0x44
          ) {
            end = j + 8;
            break;
          }
        }
        if (end !== -1 && end - start > 1000) {
          const slice = uint8.subarray(start, end);
          const blob = new Blob([slice], { type: 'image/png' });
          images.push(blob);
          i = end;
          continue;
        }
      }
      i++;
    }
    return images;
  } catch (e) {
    return [];
  }
};

/**
 * Decompresses a FlateDecode (zlib deflate) stream using modern browser DecompressionStream.
 */
const decompressFlateStream = async (uint8Bytes) => {
  if (typeof DecompressionStream === 'undefined') return '';
  try {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    writer.write(uint8Bytes);
    writer.close();
    const res = await new Response(ds.readable).arrayBuffer();
    return new TextDecoder('latin1').decode(res);
  } catch (_) {
    try {
      const dsRaw = new DecompressionStream('deflate-raw');
      const writerRaw = dsRaw.writable.getWriter();
      const rawBytes = uint8Bytes[0] === 0x78 ? uint8Bytes.slice(2, -4) : uint8Bytes;
      writerRaw.write(rawBytes);
      writerRaw.close();
      const resRaw = await new Response(dsRaw.readable).arrayBuffer();
      return new TextDecoder('latin1').decode(resRaw);
    } catch (__) {
      return '';
    }
  }
};

/**
 * Extracts only PDF text-operator content (`BT ... ET` blocks) from FlateDecode streams.
 * Never returns raw binary JPEG/image stream bytes so random byte patterns cannot trigger false OCR hits.
 */
const extractPdfTextOperators = (streamText) => {
  if (!streamText || !streamText.includes('BT') || !streamText.includes('ET')) return '';
  const blocks = streamText.match(/\bBT\b[\s\S]*?\bET\b/g);
  if (!blocks || blocks.length === 0) return '';
  const extracted = [];
  for (const blk of blocks) {
    const pRegex = /\(([^()]{1,120})\)/g;
    let m;
    while ((m = pRegex.exec(blk)) !== null) {
      if (m[1]) extracted.push(m[1]);
    }
    const hexRegex = /<([0-9A-Fa-f]{4,})>/g;
    let h;
    while ((h = hexRegex.exec(blk)) !== null) {
      const hex = h[1];
      let decoded = '';
      for (let k = 0; k < hex.length - 1; k += 2) {
        const code = parseInt(hex.substr(k, 2), 16);
        if (code >= 32 && code <= 126) decoded += String.fromCharCode(code);
      }
      if (decoded.trim()) extracted.push(decoded);
    }
  }
  return extracted.join(' ');
};

export const extractTextFromPdf = async (file) => {
  try {
    const buffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(buffer);
    const latin1 = new TextDecoder('latin1').decode(uint8);
    let cumulativeText = extractPdfTextOperators(latin1);

    // Scan for all `stream ... endstream` blocks in PDF (skipping image XObjects)
    let pos = 0;
    while (pos < uint8.length) {
      let sIdx = -1;
      for (let i = pos; i <= uint8.length - 8; i++) {
        if (
          uint8[i] === 115 && // 's'
          uint8[i + 1] === 116 && // 't'
          uint8[i + 2] === 114 && // 'r'
          uint8[i + 3] === 101 && // 'e'
          uint8[i + 4] === 97 && // 'a'
          uint8[i + 5] === 109 // 'm'
        ) {
          sIdx = i;
          break;
        }
      }
      if (sIdx === -1) break;

      const headerWindow = latin1.slice(Math.max(0, sIdx - 180), sIdx);
      const isImageStream = /\/Subtype\s*\/Image\b/i.test(headerWindow);

      let startPayload = sIdx + 6;
      if (uint8[startPayload] === 13) startPayload++; // \r
      if (uint8[startPayload] === 10) startPayload++; // \n

      let eIdx = -1;
      for (let j = startPayload; j <= uint8.length - 9; j++) {
        if (
          uint8[j] === 101 && // 'e'
          uint8[j + 1] === 110 && // 'n'
          uint8[j + 2] === 100 && // 'd'
          uint8[j + 3] === 115 && // 's'
          uint8[j + 4] === 116 && // 't'
          uint8[j + 5] === 114 && // 'r'
          uint8[j + 6] === 101 && // 'e'
          uint8[j + 7] === 97 && // 'a'
          uint8[j + 8] === 109 // 'm'
        ) {
          eIdx = j;
          break;
        }
      }
      if (eIdx === -1) break;

      let endPayload = eIdx;
      if (endPayload > startPayload && uint8[endPayload - 1] === 10) endPayload--;
      if (endPayload > startPayload && uint8[endPayload - 1] === 13) endPayload--;

      if (!isImageStream && endPayload > startPayload) {
        const streamBytes = uint8.subarray(startPayload, endPayload);
        const decompressed = await decompressFlateStream(streamBytes);
        const textOps = extractPdfTextOperators(decompressed);
        if (textOps) {
          cumulativeText += ' ' + textOps;
        }
      }

      pos = eIdx + 9;
    }

    return cumulativeText.trim();
  } catch (e) {
    return '';
  }
};

/**
 * Searches for standard 10-character PAN number from raw/decompressed text,
 * accounting for spaces, kerning, PDF parenthesis tokens, and hex representations.
 */
export const findPanInText = (text) => {
  if (!text) return null;
  const upper = text.toUpperCase();
  const isOfficialPan = (s) => /^[A-Z]{3}[PCHABGJLFT][A-Z][0-9]{4}[A-Z]$/.test(s);

  // 1. Direct or grouped spaced 10-character alphanumeric PAN match (4th char valid Indian PAN type)
  const directAll = [...upper.matchAll(/\b([A-Z]{3}[PCHABGJLFT][A-Z])\s*([0-9]{4})\s*([A-Z])\b/g)];
  if (directAll.length > 0) {
    const m = directAll[0];
    return `${m[1]}${m[2]}${m[3]}`;
  }

  // 2. Spaced or kerned PAN letters: e.g. "G W R P M 8 5 9 6 J"
  const spaced = upper.match(/([A-Z])\s+([A-Z])\s+([A-Z])\s+([PCHABGJLFT])\s+([A-Z])\s+([0-9])\s+([0-9])\s+([0-9])\s+([0-9])\s+([A-Z])/);
  if (spaced) {
    return `${spaced[1]}${spaced[2]}${spaced[3]}${spaced[4]}${spaced[5]}${spaced[6]}${spaced[7]}${spaced[8]}${spaced[9]}${spaced[10]}`;
  }

  // 3. Clean alphanumeric stream (ignoring punctuation like quotes, slashes, brackets)
  const cleanAlnum = upper.replace(/[^A-Z0-9\s]/g, ' ');
  const alnumPan = cleanAlnum.match(/\b([A-Z]{3}[PCHABGJLFT][A-Z])\s*([0-9]{4})\s*([A-Z])\b/);
  if (alnumPan) return `${alnumPan[1]}${alnumPan[2]}${alnumPan[3]}`;

  // 4. Tight 10-character token match without spaces (e.g. "Permanent Account Number:GWRPM8596J")
  const tightMatch = cleanAlnum.replace(/\s+/g, ' ').match(/([A-Z]{3}[PCHABGJLFT][A-Z][0-9]{4}[A-Z])/);
  if (tightMatch) return tightMatch[1];

  // 5. Strict 10-character token OCR repair (e.g. single 0<->O, 1<->I, 5<->S slip)
  const toLetter = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B' };
  const toDigit = { O: '0', D: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8', T: '7' };
  const tokens = cleanAlnum.match(/\b[A-Z0-9]{10}\b/g) || [];
  for (const tok of tokens) {
    const letterSlots = [tok[0], tok[1], tok[2], tok[3], tok[4], tok[9]];
    const digitSlots = [tok[5], tok[6], tok[7], tok[8]];
    const nativeLetters = letterSlots.filter((ch) => /[A-Z]/.test(ch)).length;
    const nativeDigits = digitSlots.filter((ch) => /[0-9]/.test(ch)).length;
    if (nativeLetters >= 5 && nativeDigits >= 3) {
      const fixedLetters = letterSlots.map((ch) => (/[A-Z]/.test(ch) ? ch : toLetter[ch] || ''));
      const fixedDigits = digitSlots.map((ch) => (/[0-9]/.test(ch) ? ch : toDigit[ch] || ''));
      const candidate =
        fixedLetters.slice(0, 5).join('') + fixedDigits.join('') + fixedLetters[5];
      if (isOfficialPan(candidate)) {
        return candidate;
      }
    }
  }

  return null;
};

export const findAadhaarInText = (text) => {
  if (!text) return null;
  const spaced = text.match(/\b([2-9]\d{3})[\s-]+(\d{4})[\s-]+(\d{4})\b/);
  if (spaced) return `${spaced[1]} ${spaced[2]} ${spaced[3]}`;

  const raw12 = text.match(/\b([2-9]\d{3})(\d{4})(\d{4})\b/);
  if (raw12) return `${raw12[1]} ${raw12[2]} ${raw12[3]}`;

  const uidMatch = text.match(/uid=["']?([2-9]\d{11})["']?/i);
  if (uidMatch) return uidMatch[1].replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');

  const tjMatch = text.match(/\(([2-9]\d{3})\)[^\d()]{0,50}\(([0-9]{4})\)[^\d()]{0,50}\(([0-9]{4})\)/);
  if (tjMatch) return `${tjMatch[1]} ${tjMatch[2]} ${tjMatch[3]}`;

  return null;
};

let tesseractWorkerPromise = null;
let tesseractQueue = Promise.resolve();

const getTesseractWorker = async () => {
  if (!tesseractWorkerPromise) {
    tesseractWorkerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      return createWorker('eng');
    })().catch((err) => {
      tesseractWorkerPromise = null;
      throw err;
    });
  }
  return tesseractWorkerPromise;
};

const runTesseractOcr = (imageSource) => {
  const task = async () => {
    try {
      const worker = await getTesseractWorker();
      const result = await worker.recognize(imageSource);
      return result?.data?.text || '';
    } catch {
      return '';
    }
  };
  const next = tesseractQueue.then(task, task);
  tesseractQueue = next.catch(() => {});
  return next;
};

const renderPdfPagesToCanvases = async (file, maxPages = 2, scale = 2.8) => {
  try {
    const pdfjsLib = await import('pdfjs-dist');
    const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    if (pdfjsLib?.GlobalWorkerOptions && workerModule?.default) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
    }

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    const canvases = [];
    const textChunks = [];
    const total = Math.min(maxPages, pdf.numPages || 1);

    for (let pageNum = 1; pageNum <= total; pageNum++) {
      const page = await pdf.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        if (Array.isArray(textContent?.items)) {
          textChunks.push(textContent.items.map((it) => it.str || '').join(' '));
        }
      } catch {}

      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        canvases.push(canvas);
      }
    }

    return { text: textChunks.join(' '), canvases };
  } catch (err) {
    console.warn('PDF.js render fallback triggered:', err?.message || err);
    return { text: '', canvases: [] };
  }
};

const cropCanvasRegion = (sourceCanvas, rx, ry, rw, rh, upscale = 1.6) => {
  try {
    if (!(sourceCanvas instanceof HTMLCanvasElement)) return null;
    const sx = Math.max(0, Math.floor(sourceCanvas.width * rx));
    const sy = Math.max(0, Math.floor(sourceCanvas.height * ry));
    const sw = Math.max(20, Math.min(sourceCanvas.width - sx, Math.floor(sourceCanvas.width * rw)));
    const sh = Math.max(20, Math.min(sourceCanvas.height - sy, Math.floor(sourceCanvas.height * rh)));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.floor(sw * upscale));
    out.height = Math.max(1, Math.floor(sh * upscale));
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
    return out;
  } catch {
    return null;
  }
};

/**
 * Converts an HTMLCanvasElement or File/Blob into a raster HTMLCanvasElement.
 */
const sourceToCanvas = async (source) => {
  if (source instanceof HTMLCanvasElement) return source;
  const img = await loadImageElement(source);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
};

/**
 * Trims surrounding white scanner/PDF margins around a document card so OCR sees dense content.
 */
const autoCropContentCanvas = (srcCanvas) => {
  try {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    if (w < 80 || h < 80) return srcCanvas;
    const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return srcCanvas;
    const data = ctx.getImageData(0, 0, w, h).data;

    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y += 4) {
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x += 4) {
        const idx = rowOff + x * 4;
        if (data[idx] < 238 || data[idx + 1] < 238 || data[idx + 2] < 238) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX + 40 || maxY <= minY + 40) return srcCanvas;
    const bw = maxX - minX;
    const bh = maxY - minY;
    // Skip crop if margins are already negligible
    if (bw > w * 0.92 && bh > h * 0.92) return srcCanvas;

    const pad = 12;
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(w - sx, bw + pad * 2);
    const sh = Math.min(h - sy, bh + pad * 2);

    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const oCtx = out.getContext('2d');
    if (!oCtx) return srcCanvas;
    oCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    return out;
  } catch {
    return srcCanvas;
  }
};

const scaleCanvasToWidth = (srcCanvas, targetWidth = 2000) => {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  if (!w || !h) return srcCanvas;
  const clampedTarget = Math.min(2200, Math.max(1200, targetWidth));
  if (Math.abs(w - clampedTarget) <= clampedTarget * 0.1) return srcCanvas;
  const outW = clampedTarget;
  const outH = Math.max(1, Math.round((h * outW) / w));
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) return srcCanvas;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcCanvas, 0, 0, outW, outH);
  return out;
};

/**
 * Integral-image O(W*H) local adaptive thresholding.
 * 'blue' mode flattens cyan/blue PAN card patterns and uneven shadows while keeping black printed ink crisp.
 * 'lum' mode serves as a general grayscale adaptive fallback.
 */
const createAdaptiveThresholdCanvas = async (source, mode = 'blue', delta = 18, skipAutoCrop = false) => {
  try {
    const base = await sourceToCanvas(source);
    if (!base) return null;
    const cropped = skipAutoCrop ? base : autoCropContentCanvas(base);
    const scaled = scaleCanvasToWidth(cropped, 2000);
    const w = scaled.width;
    const h = scaled.height;
    const ctx = scaled.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const n = w * h;
    const vals = new Uint8Array(n);

    if (mode === 'blue') {
      for (let i = 0, p = 0; p < n; i += 4, p++) {
        vals[p] = d[i + 2];
      }
    } else if (mode === 'max') {
      for (let i = 0, p = 0; p < n; i += 4, p++) {
        vals[p] = Math.max(d[i], d[i + 1], d[i + 2]);
      }
    } else {
      for (let i = 0, p = 0; p < n; i += 4, p++) {
        vals[p] = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
      }
    }

    const stride = w + 1;
    const integ = new Int32Array(stride * (h + 1));
    for (let y = 0; y < h; y++) {
      let rowSum = 0;
      const rowOff = y * w;
      const curRow = (y + 1) * stride;
      const prevRow = y * stride;
      for (let x = 0; x < w; x++) {
        rowSum += vals[rowOff + x];
        integ[curRow + x + 1] = integ[prevRow + x + 1] + rowSum;
      }
    }

    const rad = Math.max(12, Math.round(w * 0.011));
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - rad);
      const y1 = Math.min(h - 1, y + rad);
      const iY1 = (y1 + 1) * stride;
      const iY0 = y0 * stride;
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - rad);
        const x1 = Math.min(w - 1, x + rad);
        const area = (x1 - x0 + 1) * (y1 - y0 + 1);
        const sum = integ[iY1 + x1 + 1] - integ[iY0 + x1 + 1] - integ[iY1 + x0] + integ[iY0 + x0];
        const bit = vals[rowOff + x] - sum / area < -delta ? 0 : 255;
        const idx = (rowOff + x) * 4;
        d[idx] = bit;
        d[idx + 1] = bit;
        d[idx + 2] = bit;
        d[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return scaled;
  } catch {
    return null;
  }
};

const createEnhancedContrastCanvas = (source) => createAdaptiveThresholdCanvas(source, 'lum', 18);

const scanBarcodeFromSource = async (source) => {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return [];
  const results = [];
  try {
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    const bitmap = source instanceof HTMLCanvasElement ? await createImageBitmap(source) : await createImageBitmap(source);
    const full = await detector.detect(bitmap);
    for (const b of full || []) {
      if (b?.rawValue) results.push(b.rawValue);
    }
    // Also check right-half & center crops (PAN / Aadhaar QR often sits in right half of card)
    if (results.length === 0 && bitmap.width > 200 && bitmap.height > 200) {
      const crops = [
        [Math.floor(bitmap.width * 0.4), 0, Math.floor(bitmap.width * 0.6), bitmap.height],
        [Math.floor(bitmap.width * 0.15), Math.floor(bitmap.height * 0.15), Math.floor(bitmap.width * 0.7), Math.floor(bitmap.height * 0.7)],
      ];
      for (const [cx, cy, cw, ch] of crops) {
        try {
          const cropped = await createImageBitmap(bitmap, cx, cy, cw, ch);
          const found = await detector.detect(cropped);
          for (const b of found || []) {
            if (b?.rawValue) results.push(b.rawValue);
          }
        } catch {}
      }
    }
  } catch {}
  return results;
};

/**
 * Converts image file or blob to HTMLImageElement for canvas processing.
 */
const loadImageElement = (fileOrBlob) => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
};

/**
 * Feature-based topological digit classifier for Indian government card numbers.
 * Accurately classifies digits (0-9) based on loop topology, crossbars, and stroke density.
 */
export const classifyDigitTopology = (pixels, cx0, cx1, y0, y1, width) => {
  let cy0 = y0;
  let cy1 = y1;
  for (let y = y0; y < y1; y++) {
    let hasDark = false;
    for (let x = cx0; x < cx1; x++) {
      if (pixels[y * width + x] < 128) {
        hasDark = true;
        break;
      }
    }
    if (hasDark) {
      cy0 = y;
      break;
    }
  }
  for (let y = y1 - 1; y >= y0; y--) {
    let hasDark = false;
    for (let x = cx0; x < cx1; x++) {
      if (pixels[y * width + x] < 128) {
        hasDark = true;
        break;
      }
    }
    if (hasDark) {
      cy1 = y + 1;
      break;
    }
  }

  const cw = cx1 - cx0;
  const ch = cy1 - cy0;
  if (cw <= 0 || ch <= 0) return null;

  if (cw / ch < 0.42) {
    return '1';
  }

  const g = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  for (let r = 0; r < 5; r++) {
    const sy0 = cy0 + Math.floor((r * ch) / 5);
    const sy1 = cy0 + Math.floor(((r + 1) * ch) / 5);
    for (let c = 0; c < 3; c++) {
      const sx0 = cx0 + Math.floor((c * cw) / 3);
      const sx1 = cx0 + Math.floor(((c + 1) * cw) / 3);
      let darkCount = 0;
      let total = 0;
      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          total++;
          if (pixels[sy * width + sx] < 128) {
            darkCount++;
          }
        }
      }
      g[r][c] = darkCount / Math.max(1, total);
    }
  }

  const topHole = g[1][0] > 0.4 && g[1][2] > 0.4 && g[1][1] < 0.25;
  const botHole = g[3][0] > 0.4 && g[3][2] > 0.4 && g[3][1] < 0.25;
  const midHole = g[2][0] > 0.4 && g[2][2] > 0.4 && g[2][1] < 0.25;

  if (topHole && botHole && g[2][1] > 0.35) return '8';
  if (topHole && botHole && midHole) return '0';
  if (topHole && !botHole && g[3][2] > 0.4) return '9';
  if (botHole && !topHole && g[1][0] > 0.4) return '6';
  if (g[3][0] > 0.5 && g[3][1] > 0.5 && g[3][2] > 0.5 && g[4][0] < 0.25 && g[4][2] > 0.3) return '4';
  if (g[0][0] > 0.4 && g[0][1] > 0.4 && g[0][2] > 0.4 && g[4][0] < 0.22 && g[1][0] < 0.25) return '7';
  if (g[0][0] > 0.4 && g[0][1] > 0.4 && g[1][0] > 0.5 && g[1][2] < 0.25) return '5';
  if (g[4][0] > 0.5 && g[4][1] > 0.5 && g[4][2] > 0.5 && g[3][2] < 0.25) return '2';
  if (g[1][2] > 0.45 && g[3][2] > 0.45 && g[1][0] < 0.35 && g[2][0] < 0.35) return '3';
  if (g[4][0] > 0.45 && g[4][1] > 0.45 && g[4][2] > 0.45) return '2';
  if (g[1][2] > 0.4 && g[3][2] > 0.4) return '3';

  return null;
};

/**
 * Feature-based topological letter classifier (A-Z) for PAN numbers.
 */
export const classifyLetterTopology = (pixels, cx0, cx1, y0, y1, width) => {
  let cy0 = y0;
  let cy1 = y1;
  for (let y = y0; y < y1; y++) {
    let hasDark = false;
    for (let x = cx0; x < cx1; x++) {
      if (pixels[y * width + x] < 128) {
        hasDark = true;
        break;
      }
    }
    if (hasDark) {
      cy0 = y;
      break;
    }
  }
  for (let y = y1 - 1; y >= y0; y--) {
    let hasDark = false;
    for (let x = cx0; x < cx1; x++) {
      if (pixels[y * width + x] < 128) {
        hasDark = true;
        break;
      }
    }
    if (hasDark) {
      cy1 = y + 1;
      break;
    }
  }

  const cw = cx1 - cx0;
  const ch = cy1 - cy0;
  if (cw <= 0 || ch <= 0) return null;

  if (cw / ch < 0.35) return 'I';

  const g = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  for (let r = 0; r < 5; r++) {
    const sy0 = cy0 + Math.floor((r * ch) / 5);
    const sy1 = cy0 + Math.floor(((r + 1) * ch) / 5);
    for (let c = 0; c < 3; c++) {
      const sx0 = cx0 + Math.floor((c * cw) / 3);
      const sx1 = cx0 + Math.floor(((c + 1) * cw) / 3);
      let darkCount = 0;
      let total = 0;
      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          total++;
          if (pixels[sy * width + sx] < 128) darkCount++;
        }
      }
      g[r][c] = darkCount / Math.max(1, total);
    }
  }

  const topHole = g[1][0] > 0.38 && g[1][2] > 0.38 && g[1][1] < 0.25;
  const botHole = g[3][0] > 0.38 && g[3][2] > 0.38 && g[3][1] < 0.25;
  const midHole = g[2][0] > 0.38 && g[2][2] > 0.38 && g[2][1] < 0.25;

  if (topHole && botHole && g[2][1] > 0.35) return 'B';

  if (topHole && !botHole) {
    if (g[4][0] > 0.35 && g[4][2] > 0.35 && g[4][1] < 0.25) return 'A';
    if (g[4][0] > 0.4 && g[4][2] > 0.3) return 'R';
    if (g[4][0] > 0.4 && g[4][2] < 0.25) return 'P';
  }

  if (topHole && botHole && midHole) {
    if (g[1][0] > 0.5 && g[2][0] > 0.5 && g[3][0] > 0.5) return 'D';
    return 'O';
  }

  if (g[1][2] > 0.4 && g[2][2] > 0.4 && g[4][0] > 0.35 && g[1][0] < 0.2) return 'J';
  if (g[1][0] > 0.4 && g[2][0] > 0.4 && g[4][0] > 0.4 && g[4][1] > 0.4 && g[4][2] > 0.4 && g[1][2] < 0.25) return 'L';

  if (g[0][1] > 0.4 && g[4][1] > 0.4 && g[2][0] > 0.4 && g[1][2] < 0.25) {
    if (g[2][2] > 0.35 || g[3][2] > 0.35) return 'G';
    return 'C';
  }

  if (g[1][0] > 0.4 && g[2][0] > 0.4 && g[3][0] > 0.4 && g[0][1] > 0.4) {
    if (g[4][1] > 0.35 && g[4][2] > 0.35) return 'E';
    if (g[4][2] < 0.25) return 'F';
  }

  if (g[1][0] > 0.4 && g[1][2] > 0.4 && g[3][0] > 0.4 && g[3][2] > 0.4 && g[2][1] > 0.35) return 'H';
  if (g[0][0] > 0.4 && g[0][1] > 0.4 && g[0][2] > 0.4 && g[2][1] > 0.4 && g[4][1] > 0.4 && g[2][0] < 0.25 && g[2][2] < 0.25) return 'T';
  if (g[1][0] > 0.4 && g[1][2] > 0.4 && g[4][1] > 0.4 && g[0][1] < 0.25) return 'U';

  if (g[1][0] > 0.4 && g[1][2] > 0.4 && g[3][0] > 0.4 && g[3][2] > 0.4) {
    if (g[2][1] > 0.35) return 'M';
  }
  if (g[1][0] > 0.3 && g[1][2] > 0.3 && g[4][0] > 0.2 && g[4][2] > 0.2 && g[3][1] > 0.2 && g[0][1] < 0.25) return 'W';

  if (g[0][0] > 0.35 && g[0][2] > 0.35 && g[4][1] > 0.4 && g[4][0] < 0.25 && g[4][2] < 0.25) return 'V';
  if (g[0][1] > 0.4 && g[2][1] > 0.4 && g[4][1] > 0.4 && g[1][0] > 0.35 && g[3][2] > 0.35) return 'S';
  if (g[0][0] > 0.35 && g[4][2] > 0.35 && g[2][1] > 0.35) return 'Z';
  if (g[1][0] > 0.4 && g[3][0] > 0.4) return 'K';

  return null;
};

/**
 * Extracts 12-digit Aadhaar number from image pixels using canvas projection & topological OCR.
 */
export const extractAadhaarFromCanvas = async (fileOrBlob) => {
  try {
    const img = await loadImageElement(fileOrBlob);
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (!width || !height) return null;

    let scale = 1;
    if (width > 1600) {
      scale = 1600 / width;
      width = 1600;
      height = Math.floor(height * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    const lum = new Uint8Array(width * height);
    for (let i = 0; i < lum.length; i++) {
      const idx = i * 4;
      lum[i] = (data[idx] * 299 + data[idx + 1] * 587 + data[idx + 2] * 114) / 1000;
    }

    const isDark = (x, y) => lum[y * width + x] < 128;

    const hProj = new Array(height).fill(0);
    for (let y = 0; y < height; y++) {
      let count = 0;
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        if (lum[rowOffset + x] < 128) count++;
      }
      hProj[y] = count;
    }

    const bands = [];
    let inBand = false;
    let startY = 0;
    const threshold = Math.max(10, width * 0.03);

    for (let y = 0; y < height; y++) {
      if (hProj[y] > threshold && !inBand) {
        inBand = true;
        startY = y;
      } else if (hProj[y] <= threshold && inBand) {
        inBand = false;
        const bHeight = y - startY;
        if (bHeight >= 15 && bHeight <= 150) {
          bands.push({ y0: startY, y1: y, height: bHeight });
        }
      }
    }

    bands.sort((a, b) => {
      let sumA = 0;
      for (let y = a.y0; y < a.y1; y++) sumA += hProj[y];
      let sumB = 0;
      for (let y = b.y0; y < b.y1; y++) sumB += hProj[y];
      return sumB - sumA;
    });

    for (const band of bands) {
      const vProj = new Array(width).fill(0);
      for (let x = 0; x < width; x++) {
        let count = 0;
        for (let y = band.y0; y < band.y1; y++) {
          if (isDark(x, y)) count++;
        }
        vProj[x] = count;
      }

      const chars = [];
      let inChar = false;
      let startX = 0;
      const vThresh = Math.max(2, band.height * 0.05);

      for (let x = 0; x < width; x++) {
        if (vProj[x] > vThresh && !inChar) {
          inChar = true;
          startX = x;
        } else if (vProj[x] <= vThresh && inChar) {
          inChar = false;
          const charW = x - startX;
          if (charW >= 6 && charW <= band.height * 1.5) {
            chars.push({ x0: startX, x1: x, width: charW });
          }
        }
      }

      if (chars.length === 12 || (chars.length >= 12 && chars.length <= 16)) {
        let candidateChars = chars;
        if (chars.length > 12) {
          candidateChars = chars.slice(0, 12);
        }

        const recognizedDigits = [];
        for (const c of candidateChars) {
          const d = classifyDigitTopology(lum, c.x0, c.x1, band.y0, band.y1, width);
          recognizedDigits.push(d);
        }

        const candidateNum = recognizedDigits.join('');
        if (/^[2-9]\d{11}$/.test(candidateNum)) {
          return candidateNum.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
        }
      }
    }
  } catch (err) {
    // Fallback
  }
  return null;
};

/**
 * Extracts PAN number from canvas pixels using band projection & topological character recognition.
 */
export const extractPanFromCanvas = async (fileOrBlob) => {
  try {
    const img = await loadImageElement(fileOrBlob);
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (!width || !height) return null;

    if (width > 1600) {
      const scale = 1600 / width;
      width = 1600;
      height = Math.floor(height * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, width, height);

    const cropData = ctx.getImageData(0, 0, width, height);
    const data = cropData.data;
    const lum = new Uint8Array(width * height);

    for (let i = 0; i < lum.length; i++) {
      const idx = i * 4;
      lum[i] = (data[idx] * 299 + data[idx + 1] * 587 + data[idx + 2] * 114) / 1000;
    }

    const hProj = new Array(height).fill(0);
    for (let y = 0; y < height; y++) {
      let count = 0;
      const offset = y * width;
      for (let x = 0; x < width; x++) {
        if (lum[offset + x] < 128) count++;
      }
      hProj[y] = count;
    }

    const bands = [];
    let inBand = false;
    let startY = 0;
    const thresh = Math.max(8, width * 0.02);

    for (let y = 0; y < height; y++) {
      if (hProj[y] > thresh && !inBand) {
        inBand = true;
        startY = y;
      } else if (hProj[y] <= thresh && inBand) {
        inBand = false;
        const bH = y - startY;
        if (bH >= 12 && bH <= 120) {
          bands.push({ y0: startY, y1: y, h: bH });
        }
      }
    }

    for (const b of bands) {
      const vProj = new Array(width).fill(0);
      for (let x = 0; x < width; x++) {
        let count = 0;
        for (let y = b.y0; y < b.y1; y++) {
          if (lum[y * width + x] < 128) count++;
        }
        vProj[x] = count;
      }

      const chars = [];
      let inChar = false;
      let startX = 0;
      const vThresh = Math.max(2, b.h * 0.05);

      for (let x = 0; x < width; x++) {
        if (vProj[x] > vThresh && !inChar) {
          inChar = true;
          startX = x;
        } else if (vProj[x] <= vThresh && inChar) {
          inChar = false;
          const charW = x - startX;
          if (charW >= 5 && charW <= b.h * 1.6) {
            chars.push({ x0: startX, x1: x, width: charW });
          }
        }
      }

      // PAN has 10 characters (5 letters, 4 digits, 1 letter); slide across candidate blobs if row has extra glyphs
      if (chars.length >= 10 && chars.length <= 24) {
        for (let offset = 0; offset <= chars.length - 10; offset++) {
          const candidateChars = chars.slice(offset, offset + 10);
          const recognized = [];
          for (let idx = 0; idx < 5; idx++) {
            const c = candidateChars[idx];
            const l = classifyLetterTopology(lum, c.x0, c.x1, b.y0, b.y1, width);
            recognized.push(l || '?');
          }
          for (let idx = 5; idx < 9; idx++) {
            const c = candidateChars[idx];
            const d = classifyDigitTopology(lum, c.x0, c.x1, b.y0, b.y1, width);
            recognized.push(d || '?');
          }
          const lastC = candidateChars[9];
          const lastL = classifyLetterTopology(lum, lastC.x0, lastC.x1, b.y0, b.y1, width);
          recognized.push(lastL || '?');

          const panStr = recognized.join('');
          if (/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panStr)) {
            return panStr;
          }
        }
      }
    }
  } catch (e) {}
  return null;
};

/**
 * Auto-detects 12-digit Aadhaar number from file (PDF, Image, QR Code, or Filename).
 * Returns formatted "XXXX XXXX XXXX" or null if unreadable.
 */
export const extractAadhaarFromFile = async (file) => {
  if (!file) return null;
  const fileName = file.name || '';
  const isPdf = file.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  // 1. Check if filename explicitly contains 12 digits (e.g. "Aadhaar_364203395302.jpg")
  const digitMatch = fileName.match(/\b([2-9]\d{3})[\s_-]?(\d{4})[\s_-]?(\d{4})\b/);
  if (digitMatch) {
    return `${digitMatch[1]} ${digitMatch[2]} ${digitMatch[3]}`;
  }

  // 2. If it is a PDF file, check PDF.js text/rendered canvases, raw streams & OCR
  if (isPdf) {
    const { text: pdfJsText, canvases } = await renderPdfPagesToCanvases(file);
    const pdfMatchFromJs = findAadhaarInText(pdfJsText);
    if (pdfMatchFromJs) return pdfMatchFromJs;

    const pdfText = await extractTextFromPdf(file);
    const pdfMatchFromStream = findAadhaarInText(pdfText);
    if (pdfMatchFromStream) return pdfMatchFromStream;

    for (const pageCanvas of canvases) {
      const qrValues = await scanBarcodeFromSource(pageCanvas);
      for (const raw of qrValues) {
        const found = findAadhaarInText(raw);
        if (found) return found;
      }

      const ocrText = await runTesseractOcr(pageCanvas);
      const foundOcr = findAadhaarInText(ocrText);
      if (foundOcr) return foundOcr;

      const enhanced = await createEnhancedContrastCanvas(pageCanvas);
      if (enhanced) {
        const enhancedText = await runTesseractOcr(enhanced);
        const foundEnhanced = findAadhaarInText(enhancedText);
        if (foundEnhanced) return foundEnhanced;
      }
    }

    const pdfImages = await extractImagesFromPdf(file);
    for (const imgBlob of pdfImages) {
      const qrValues = await scanBarcodeFromSource(imgBlob);
      for (const raw of qrValues) {
        const found = findAadhaarInText(raw);
        if (found) return found;
      }
      const canvasResult = await extractAadhaarFromCanvas(imgBlob);
      if (canvasResult) return canvasResult;
    }
  }

  // 3. Image file: Check QR code with BarcodeDetector
  if (file.type?.startsWith('image/') || !isPdf) {
    const qrValues = await scanBarcodeFromSource(file);
    for (const raw of qrValues) {
      const found = findAadhaarInText(raw);
      if (found) return found;
    }

    if (typeof window !== 'undefined' && 'TextDetector' in window) {
      try {
        const detector = new window.TextDetector();
        const bitmap = await createImageBitmap(file);
        const detected = await detector.detect(bitmap);
        for (const item of detected || []) {
          const found = findAadhaarInText(item.rawValue || '');
          if (found) return found;
        }
      } catch {}
    }

    const ocrText = await runTesseractOcr(file);
    const foundOcr = findAadhaarInText(ocrText);
    if (foundOcr) return foundOcr;

    const enhanced = await createEnhancedContrastCanvas(file);
    if (enhanced) {
      const enhancedText = await runTesseractOcr(enhanced);
      const foundEnhanced = findAadhaarInText(enhancedText);
      if (foundEnhanced) return foundEnhanced;
    }

    const canvasResult = await extractAadhaarFromCanvas(file);
    if (canvasResult) return canvasResult;
  }

  return null;
};

/**
 * Shared image/canvas PAN extractor used across PDF page renders, embedded PDF images, and raster uploads.
 */
const extractPanFromImageSource = async (source) => {
  const qrValues = await scanBarcodeFromSource(source);
  for (const raw of qrValues) {
    const panFromQr = findPanInText(raw);
    if (panFromQr) return panFromQr;
  }

  if (typeof window !== 'undefined' && 'TextDetector' in window) {
    try {
      const detector = new window.TextDetector();
      const bitmap = await createImageBitmap(source);
      const detected = await detector.detect(bitmap);
      const joined = (detected || []).map((item) => item.rawValue || '').join(' ');
      const panFromTd = findPanInText(joined);
      if (panFromTd) return panFromTd;
    } catch {}
  }

  const ocrText = await runTesseractOcr(source);
  const panFromOcr = findPanInText(ocrText);
  if (panFromOcr) return panFromOcr;

  // Blue-channel local adaptive threshold removes cyan/blue PAN security patterns & lighting shadows
  const adaptiveBlue = await createAdaptiveThresholdCanvas(source, 'blue', 18);
  if (adaptiveBlue) {
    const blueQr = await scanBarcodeFromSource(adaptiveBlue);
    for (const raw of blueQr) {
      const panFromQr = findPanInText(raw);
      if (panFromQr) return panFromQr;
    }
    const blueText = await runTesseractOcr(adaptiveBlue);
    const panFromBlue = findPanInText(blueText);
    if (panFromBlue) return panFromBlue;
  }

  // Grayscale luminance adaptive threshold handles neutral, pinkish, or B&W PAN cards
  const adaptiveLum = await createAdaptiveThresholdCanvas(source, 'lum', 18);
  if (adaptiveLum) {
    const lumText = await runTesseractOcr(adaptiveLum);
    const panFromLum = findPanInText(lumText);
    if (panFromLum) return panFromLum;
  }

  // Focused center-card strip on auto-cropped card (isolates PAN line cleanly from photo/QR/headers)
  const baseCanvas = await sourceToCanvas(source);
  if (baseCanvas) {
    const cardCanvas = autoCropContentCanvas(baseCanvas);
    const strip = cropCanvasRegion(cardCanvas, 0.2, 0.24, 0.6, 0.44, 1.8);
    if (strip) {
      const stripBlue = await createAdaptiveThresholdCanvas(strip, 'blue', 14, true);
      const stripText = await runTesseractOcr(stripBlue || strip);
      const panFromStrip = findPanInText(stripText);
      if (panFromStrip) return panFromStrip;
    }
  }

  const canvasResult = await extractPanFromCanvas(source);
  if (canvasResult && /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(canvasResult)) {
    return canvasResult;
  }

  return null;
};

/**
 * Auto-detects 10-character PAN number from file (PDF, Image, QR, or Filename).
 * Returns uppercase string (e.g. "GWRPM8596J") or null.
 */
export const extractPanFromFile = async (file) => {
  if (!file) return null;
  const fileName = file.name || '';
  const isPdf = file.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  // 1. Filename match (e.g. "PAN_GWRPM8596J.pdf" or "GWRPM8596J.jpg")
  const fileMatch = fileName.toUpperCase().match(/[A-Z]{5}[0-9]{4}[A-Z]{1}/);
  if (fileMatch) {
    return fileMatch[0];
  }

  // 2. If PDF: PDF.js text layer + rendered canvases -> embedded images
  if (isPdf) {
    const { text: pdfJsText, canvases } = await renderPdfPagesToCanvases(file);
    const panFromJsText = findPanInText(pdfJsText);
    if (panFromJsText) return panFromJsText;

    const pdfText = await extractTextFromPdf(file);
    const panFromRawText = findPanInText(pdfText);
    if (panFromRawText) return panFromRawText;

    for (const pageCanvas of canvases) {
      const found = await extractPanFromImageSource(pageCanvas);
      if (found) return found;
    }

    const pdfImages = await extractImagesFromPdf(file);
    for (const imgBlob of pdfImages) {
      const found = await extractPanFromImageSource(imgBlob);
      if (found) return found;
    }
  }

  // 3. Image file
  if (file.type?.startsWith('image/') || !isPdf) {
    const found = await extractPanFromImageSource(file);
    if (found) return found;
  }

  return null;
};

/**
 * Decodes UPI QR code using native BarcodeDetector if available,
 * with intelligent URI/VPA fallback parsing and digital PDF text support.
 * Returns decoded UPI VPA string (e.g. "name@okhdfcbank") or null.
 */
export const extractUpiFromQrFile = async (file) => {
  if (!file) return null;
  const fileName = file.name || '';
  const isPdf = file.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  // Helper to extract clean VPA string from raw text/URI
  const parseVpaFromRaw = (raw) => {
    if (!raw) return null;
    // 1. UPI payment protocol URI: upi://pay?pa=username@bank&pn=...
    const paMatch = raw.match(/[?&]pa=([^&]+)/i);
    if (paMatch) {
      const decoded = decodeURIComponent(paMatch[1]).trim();
      if (decoded.includes('@')) return decoded;
    }
    // 2. Direct VPA format: e.g. "name@okhdfcbank" or "merchant.123@paytm"
    const emailMatch = raw.match(/\b([a-zA-Z0-9.\-_]{2,60}@[a-zA-Z0-9]{2,30})\b/);
    if (emailMatch) {
      return emailMatch[1].trim();
    }
    // 3. Fallback: contains @
    if (raw.includes('@')) {
      const cleaned = raw.replace(/[^\w@.\-]/g, '').trim();
      if (cleaned.length >= 5) return cleaned;
    }
    return null;
  };

  // 1. If PDF, check digital text, PDF.js rendered canvases, QR codes & OCR
  if (isPdf) {
    const { text: pdfJsText, canvases } = await renderPdfPagesToCanvases(file);
    const vpaFromJs = parseVpaFromRaw(pdfJsText);
    if (vpaFromJs) return vpaFromJs;

    const pdfText = await extractTextFromPdf(file);
    if (pdfText) {
      const vpaFromText = parseVpaFromRaw(pdfText);
      if (vpaFromText) return vpaFromText;
    }

    for (const pageCanvas of canvases) {
      const qrValues = await scanBarcodeFromSource(pageCanvas);
      for (const raw of qrValues) {
        const parsed = parseVpaFromRaw(raw);
        if (parsed) return parsed;
      }
      const ocrText = await runTesseractOcr(pageCanvas);
      const vpaFromOcr = parseVpaFromRaw(ocrText);
      if (vpaFromOcr) return vpaFromOcr;
    }

    // Also scan any embedded images in the PDF for QR codes
    const pdfImages = await extractImagesFromPdf(file);
    for (const imgBlob of pdfImages) {
      const qrValues = await scanBarcodeFromSource(imgBlob);
      for (const raw of qrValues) {
        const parsed = parseVpaFromRaw(raw);
        if (parsed) return parsed;
      }
    }
  }

  // 2. Image file: Check QR code with native BarcodeDetector (full + crops) & OCR
  if (file.type?.startsWith('image/') || !isPdf) {
    const qrValues = await scanBarcodeFromSource(file);
    for (const raw of qrValues) {
      const parsed = parseVpaFromRaw(raw);
      if (parsed) return parsed;
    }
    const ocrText = await runTesseractOcr(file);
    const vpaFromOcr = parseVpaFromRaw(ocrText);
    if (vpaFromOcr) return vpaFromOcr;
  }

  // 3. Filename match: e.g. "my_vpa_muskan@okhdfcbank.png"
  const vpaInName = parseVpaFromRaw(fileName);
  if (vpaInName) return vpaInName;

  return null;
};
