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

/* ---------------------------------------------------------------------------
 * Matching the same story across outlets.
 *
 * Plain token overlap on headlines is too blunt: two desks rewrite the same
 * event into sentences that share almost no words. "Jordan executes nine
 * convicted of terrorism offences" and "Jordan executes three men over deadly
 * church shooting" are one event and score 0.2 on raw Jaccard, so the brief
 * reported it twice, each time as a single unconfirmed source.
 *
 * So: weight rare words above common ones, read the standfirst as well as the
 * headline, and require the two to agree on at least two salient terms —
 * proper nouns, places, numbers — before they are called the same story. The
 * weighting is computed over the day's own harvest, so "Israel" counts for
 * little on a day thick with Israel coverage and a great deal on a day
 * without.
 * ------------------------------------------------------------------------ */

const STOP = new Set(('the a an of in on at to for and as is are was were says say said after over amid '
  + 'with from by its his her their our new more than that this these those not but out up down off '
  + 'about into during before while against between among through you your we they he she it').split(' '));

export function tokens(text) {
  return normTitle(text).split(' ').filter((w) => w.length > 2 && !STOP.has(w));
}

/** Words that carry the identity of an event: proper nouns and figures. */
export function salient(article) {
  const out = new Set();
  const raw = `${article.title || ''} ${article.summary || ''}`;
  for (const m of raw.matchAll(/\b([A-Z][\p{L}'’-]{2,})/gu)) out.add(m[1].toLowerCase());
  for (const m of raw.matchAll(/\b(\d[\d,.]*)\b/g)) out.add(m[1].replace(/[,.]$/, ''));
  for (const m of raw.matchAll(/[\u0600-\u06FF]{4,}/g)) out.add(m[0]);
  for (const w of STOP) out.delete(w);
  return out;
}

/** Inverse document frequency over the day's own harvest. */
export function buildIdf(articles) {
  const df = new Map();
  for (const a of articles) {
    for (const w of new Set(tokens(`${a.title || ''} ${a.summary || ''}`))) {
      df.set(w, (df.get(w) || 0) + 1);
    }
  }
  const n = Math.max(1, articles.length);
  return (w) => Math.log((n + 1) / ((df.get(w) || 0) + 1)) + 1;
}

/** Weighted overlap of two articles, 0..1, with the salient-term gate applied. */
export function articleSimilarity(a, b, idf, salientCache) {
  const ta = new Set(tokens(`${a.title || ''} ${a.summary || ''}`));
  const tb = new Set(tokens(`${b.title || ''} ${b.summary || ''}`));
  if (!ta.size || !tb.size) return 0;

  let inter = 0, union = 0;
  for (const w of ta) { const v = idf(w); union += v; if (tb.has(w)) inter += v; }
  for (const w of tb) if (!ta.has(w)) union += idf(w);
  const weighted = union ? inter / union : 0;

  const sa = salientCache.get(a) || salient(a);
  const sb = salientCache.get(b) || salient(b);
  salientCache.set(a, sa); salientCache.set(b, sb);
  let shared = 0;
  for (const w of sa) if (sb.has(w)) shared++;
  const smaller = Math.max(1, Math.min(sa.size, sb.size));
  const salientScore = shared / smaller;

  // Two stories must agree on at least two names, places or figures. Without
  // this, rare-word weighting alone merges unrelated stories that happen to
  // share one unusual term.
  if (shared < 2) return 0;

  return 0.55 * weighted + 0.45 * salientScore;
}
