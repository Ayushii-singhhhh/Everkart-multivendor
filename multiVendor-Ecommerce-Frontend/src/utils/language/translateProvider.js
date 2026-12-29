// src/utils/language/translateProvider.js

/**
 * TEMPORARY UNOFFICIAL TRANSLATION PROVIDER
 * ---------------------------------------------------------------------------
 * Currently calls unofficial public endpoints (`translate.googleapis.com` and
 * `api.mymemory.translated.net`) directly from the browser for quick prototyping.
 * Replace the body of `translateTexts(texts, lang)` with a call to our own
 * backend proxy wrapping the official Google Cloud Translation API (e.g.
 * `POST /api/translate`) for production reliability, quotas, and API key safety.
 */

const MAX_BATCH_ENCODED_CHARS = 1800;
const MAX_ITEMS_PER_BATCH = 20;
const BATCH_CONCURRENCY = 5;
const SINGLE_FALLBACK_CONCURRENCY = 6;
const REQUEST_TIMEOUT_MS = 4500;

const fetchWithTimeout = async (url, timeoutMs = REQUEST_TIMEOUT_MS) => {
  if (typeof AbortController === 'undefined') {
    return fetch(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const runWithConcurrency = async (items, concurrency, worker) => {
  const results = new Array(items.length);
  let nextIndex = 0;

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await worker(items[idx], idx);
    }
  });

  await Promise.all(runners);
  return results;
};

const fetchGtxSingle = async (text, targetLang) => {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`GTX HTTP ${res.status}`);
  }
  const data = await res.json();
  const translated = Array.isArray(data?.[0])
    ? data[0].map((chunk) => chunk?.[0] || '').join('').trim()
    : '';

  if (!translated) {
    throw new Error('GTX returned empty translation');
  }
  return translated;
};

const fetchMyMemorySingle = async (text, targetLang) => {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=en|${encodeURIComponent(targetLang)}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }
  const json = await res.json();
  const status = Number(json?.responseStatus);
  const translated = String(json?.responseData?.translatedText || '').trim();

  if (status && status !== 200) {
    throw new Error(`MyMemory status ${status}: ${json?.responseDetails || 'limit reached'}`);
  }
  if (!translated || translated.toUpperCase().includes('MYMEMORY WARNING')) {
    throw new Error('MyMemory returned empty or warning response');
  }
  return translated;
};

const translateSingleWithFallback = async (text, targetLang) => {
  try {
    return await fetchGtxSingle(text, targetLang);
  } catch (gtxErr) {
    console.warn(`[AutoTranslate] Primary provider failed for "${text.slice(0, 40)}":`, gtxErr?.message || gtxErr);
  }

  try {
    return await fetchMyMemorySingle(text, targetLang);
  } catch (mmErr) {
    console.warn(`[AutoTranslate] Fallback provider failed for "${text.slice(0, 40)}":`, mmErr?.message || mmErr);
    return null;
  }
};

const fetchGtxBatch = async (cleanedTexts, targetLang) => {
  const joined = cleanedTexts.join('\n');
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(joined)}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`GTX batch HTTP ${res.status}`);
  }

  const data = await res.json();
  const fullTranslated = Array.isArray(data?.[0])
    ? data[0].map((chunk) => chunk?.[0] || '').join('')
    : '';

  const parts = fullTranslated.split('\n').map((s) => s.trim());
  if (parts.length !== cleanedTexts.length || parts.some((p) => !p)) {
    throw new Error(
      `GTX batch line alignment mismatch (expected ${cleanedTexts.length}, got ${parts.length})`
    );
  }
  return parts;
};

/**
 * Translates an array of plain-text strings from English to `lang`.
 *
 * Returns:
 * - Array of `(string | null)` matching `texts` order where failed items are `null`
 *   (original English text is NEVER returned as a fake translation).
 * - Returns `null` if all providers fail across the entire input batch so callers
 *   avoid caching failed results and can notify the user and retry later.
 */
export async function translateTexts(texts, lang) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  if (!lang || lang === 'en') return texts;

  const cleaned = texts.map((t) => String(t ?? '').replace(/\r?\n/g, ' ').trim());

  // Split into URL-safe sub-batches so long text lists do not hit HTTP 414 URI limits
  const subBatches = [];
  let currentBatch = [];
  let currentEncodedLen = 0;

  for (const item of cleaned) {
    const encodedLen = encodeURIComponent(item).length + 3;
    if (
      currentBatch.length > 0 &&
      (currentEncodedLen + encodedLen > MAX_BATCH_ENCODED_CHARS || currentBatch.length >= MAX_ITEMS_PER_BATCH)
    ) {
      subBatches.push(currentBatch);
      currentBatch = [];
      currentEncodedLen = 0;
    }
    currentBatch.push(item);
    currentEncodedLen += encodedLen;
  }
  if (currentBatch.length > 0) {
    subBatches.push(currentBatch);
  }

  let successCount = 0;

  const batchResults = await runWithConcurrency(subBatches, BATCH_CONCURRENCY, async (batch) => {
    try {
      const batchTranslated = await fetchGtxBatch(batch, lang);
      successCount += batchTranslated.length;
      return batchTranslated;
    } catch (batchErr) {
      console.warn('[AutoTranslate] Batch translation failed, retrying items in parallel:', batchErr?.message || batchErr);
    }

    return runWithConcurrency(batch, SINGLE_FALLBACK_CONCURRENCY, async (item) => {
      if (!item) return null;
      const single = await translateSingleWithFallback(item, lang);
      if (single) successCount++;
      return single;
    });
  });

  const finalResults = batchResults.flat();

  if (successCount === 0) {
    console.error(`[AutoTranslate] All translation providers failed for target language "${lang}".`);
    return null;
  }

  return finalResults;
}
