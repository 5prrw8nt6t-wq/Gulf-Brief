export const TZ = 'Asia/Muscat';

/** Today's date in Muscat, as YYYY-MM-DD. */
export function muscatDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(d);
}

export function muscatStamp(d = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, dateStyle: 'full', timeStyle: 'short',
  }).format(d) + ' (GST)';
}

/** Normalise a headline for near-duplicate comparison. */
export function normTitle(t) {
  return (t || '')
    .toLowerCase()
    .replace(/[\u2018\u2019\u201c\u201d]/g, "'")
    .replace(/[^a-z0-9\u0600-\u06FF ]+/g, ' ')
    .replace(/\b(the|a|an|of|in|on|at|to|for|and|as|is|are|was|were|says|say|said|after|over|amid)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Jaccard overlap of word sets — cheap first-pass clustering. */
export function similarity(a, b) {
  const A = new Set(normTitle(a).split(' ').filter((w) => w.length > 2));
  const B = new Set(normTitle(b).split(' ').filter((w) => w.length > 2));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

export function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Run promise-returning jobs with a concurrency cap. */
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  }));
  return out;
}
