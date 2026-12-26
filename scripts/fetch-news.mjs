// Stage 1 — harvest.
// Pulls every approved RSS feed plus the GDELT index, filters out anything from a
// blocked host, and writes one flat list of candidate articles. Does no judging:
// deduplication, cross-checking and summarising all happen in stage 3.

import './lib/proxy.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { allFeeds, BY_ID, isBlockedHost } from './lib/sources.mjs';
import { parseFeed, fetchText } from './lib/rss.mjs';
import { host, pool, muscatDate } from './lib/util.mjs';

const WINDOW_HOURS = Number(process.env.WINDOW_HOURS || 36);
const OUT = process.env.RAW_OUT || 'build/raw.json';

// ---------------------------------------------------------------- GDELT
// GDELT 2.0 is free, requires no key, and indexes the output of the wire
// services and thousands of outlets worldwide. It is how Reuters, AP, AFP and
// Bloomberg copy reaches this pipeline without a five-figure licence.
const GDELT = 'https://api.gdeltproject.org/api/v2/doc/doc';

const GDELT_QUERIES = [
  {
    id: 'wires-world',
    scope: 'world',
    q: '(domainis:reuters.com OR domainis:apnews.com OR domainis:bloomberg.com OR domainis:ft.com) sourcelang:english',
  },
  {
    id: 'wires-mideast',
    scope: 'middle_east',
    q: '(Iran OR Israel OR Gaza OR Lebanon OR Syria OR Iraq OR Yemen OR Houthi OR "Red Sea" OR "Strait of Hormuz") '
     + '(domainis:reuters.com OR domainis:apnews.com OR domainis:bloomberg.com OR domainis:france24.com OR domainis:bbc.com) sourcelang:english',
  },
  {
    id: 'oman-economy',
    scope: 'oman',
    q: 'Oman (budget OR deficit OR "oil revenue" OR inflation OR rating OR Duqm OR Sohar OR Salalah OR "Vision 2040" OR OQ OR "Petroleum Development Oman" OR investment) sourcelang:english',
  },
  {
    id: 'gulf-economy',
    scope: 'economy',
    q: '("Gulf Cooperation Council" OR GCC OR OPEC OR "oil price" OR Brent) '
     + '(domainis:reuters.com OR domainis:apnews.com OR domainis:bloomberg.com OR domainis:agbi.com) sourcelang:english',
  },
  {
    id: 'global-economy',
    scope: 'economy',
    q: '("central bank" OR inflation OR "interest rate" OR tariff OR recession OR "sovereign debt") '
     + '(domainis:reuters.com OR domainis:apnews.com OR domainis:bloomberg.com) sourcelang:english',
  },
];

async function fetchGdelt(query) {
  const url = `${GDELT}?query=${encodeURIComponent(query.q)}`
            + `&mode=artlist&maxrecords=75&format=json&sort=datedesc`
            + `&timespan=${WINDOW_HOURS}h`;
  // GDELT is free and asks to be queried gently. One patient retry on a 429 costs
  // ten seconds and is the difference between an edition and an empty page.
  let res = await fetchText(url, { timeout: 40000, label: `gdelt:${query.id}` });
  // A 429 here is the shared runner's address being throttled, not us. Ten
  // seconds was not enough: on GitHub three of four queries came back empty,
  // which cost the brief its Reuters, AP and AFP coverage — the whole point of
  // querying GDELT at all. Wait properly, and treat a non-JSON body as a 429,
  // because that is what a throttled GDELT actually returns.
  const throttled = (r) => !r.ok || !String(r.text || '').trimStart().startsWith('{');
  // One patient retry, not four. The page now queries GDELT from the reader's
  // own browser, where the shared-runner rate limit does not apply, so waiting
  // minutes here for a 429 that is about GitHub's address buys nothing and was
  // pushing builds past twenty minutes.
  for (let attempt = 0; attempt < 1 && throttled(res); attempt++) {
    await new Promise((r) => setTimeout(r, 15000 * (attempt + 1)));
    res = await fetchText(url, { timeout: 40000, label: `gdelt:${query.id}` });
  }
  if (!res.ok) return { ...res, items: [] };
  let data;
  try { data = JSON.parse(res.text); }
  catch { return { ok: false, error: 'GDELT returned non-JSON (usually a rate limit)', label: res.label, items: [] }; }
  const items = (data.articles || []).map((a) => ({
    title: a.title,
    link: a.url,
    summary: '',
    // GDELT stamps are YYYYMMDDTHHMMSSZ
    published: /^\d{8}T\d{6}Z$/.test(a.seendate || '')
      ? `${a.seendate.slice(0, 4)}-${a.seendate.slice(4, 6)}-${a.seendate.slice(6, 8)}T${a.seendate.slice(9, 11)}:${a.seendate.slice(11, 13)}:${a.seendate.slice(13, 15)}Z`
      : null,
    gdeltDomain: a.domain,
    gdeltCountry: a.sourcecountry,
  }));
  return { ok: true, label: res.label, items };
}

// ------------------------------------------------- domain -> known source id
const DOMAIN_TO_SOURCE = {
  'reuters.com': 'reuters', 'apnews.com': 'ap', 'afp.com': 'afp',
  'bbc.com': 'bbc', 'bbc.co.uk': 'bbc', 'theguardian.com': 'guardian',
  'france24.com': 'france24', 'rfi.fr': 'france24', 'npr.org': 'npr',
  'dw.com': 'dw', 'aljazeera.com': 'aljazeera',
  'ft.com': 'ft', 'economist.com': 'economist', 'bloomberg.com': 'bloomberg',
  'agbi.com': 'agbi', 'al-monitor.com': 'almonitor',
  'timesofoman.com': 'timesofoman', 'omanobserver.om': 'omanobserver',
  'muscatdaily.com': 'muscatdaily',
  'imf.org': 'imf', 'worldbank.org': 'worldbank', 'opec.org': 'opec',
};

function identifySource(url, fallbackId) {
  const h = host(url);
  for (const [dom, id] of Object.entries(DOMAIN_TO_SOURCE)) {
    if (h === dom || h.endsWith('.' + dom)) return id;
  }
  return fallbackId || null;
}

// --------------------------------------------------------------------- main
async function main() {
  const since = Date.now() - WINDOW_HOURS * 3600 * 1000;
  const health = [];
  const articles = [];
  const seen = new Set();

  const push = (art) => {
    if (!art.link || isBlockedHost(art.link)) return;
    const key = art.link.split('?')[0].replace(/\/$/, '');
    if (seen.has(key)) return;
    if (art.published && Date.parse(art.published) < since) return;
    seen.add(key);
    articles.push(art);
  };

  // ---- RSS
  const feeds = allFeeds();
  const rssResults = await pool(feeds, 8, async (f) => {
    const res = await fetchText(f.url, { timeout: 20000, label: f.url });
    if (!res.ok) return { feed: f, ok: false, error: res.error, count: 0 };
    const items = parseFeed(res.text);
    return { feed: f, ok: true, count: items.length, items };
  });

  for (const r of rssResults) {
    health.push({
      kind: 'rss', source: r.feed.sourceId, url: r.feed.url,
      ok: r.ok, count: r.count, error: r.error || null,
    });
    if (!r.ok) continue;
    for (const it of r.items) {
      const sourceId = identifySource(it.link, r.feed.sourceId);
      const src = BY_ID[sourceId];
      push({
        ...it,
        sourceId,
        sourceName: src?.name || host(it.link),
        country: src?.country || null,
        tier: src?.tier || 'unknown',
        independent: src ? src.independent : false,
        feedScope: r.feed.scope,
        via: 'rss',
      });
    }
  }

  // ---- GDELT
  // Sequential, with a gap: GDELT asks for roughly one query every five
  // seconds and counts every client on the runner's address against the same
  // budget. Firing four back to back is what produced the 429s.
  let firstQuery = true;
  for (const q of GDELT_QUERIES) {
    if (!firstQuery) await new Promise((r) => setTimeout(r, 5000));
    firstQuery = false;
    const r = await fetchGdelt(q);
    health.push({ kind: 'gdelt', source: q.id, url: GDELT, ok: !!r.ok, count: r.items.length, error: r.error || null });
    for (const it of r.items) {
      const sourceId = identifySource(it.link, null);
      const src = BY_ID[sourceId];
      // Unknown domains are kept but flagged: the curator may use them for
      // corroboration only if it can name the organisation.
      push({
        ...it,
        sourceId: sourceId || `unlisted:${host(it.link)}`,
        sourceName: src?.name || host(it.link),
        country: src?.country || it.gdeltCountry || null,
        tier: src?.tier || 'unlisted',
        independent: src ? src.independent : null,
        feedScope: q.scope,
        via: 'gdelt',
      });
    }
    await new Promise((r2) => setTimeout(r2, 8000)); // GDELT asks for one request per 5s
  }

  articles.sort((a, b) => (Date.parse(b.published || 0) || 0) - (Date.parse(a.published || 0) || 0));

  const payload = {
    harvested_at: new Date().toISOString(),
    edition_date: muscatDate(),
    window_hours: WINDOW_HOURS,
    counts: {
      total: articles.length,
      by_tier: articles.reduce((m, a) => ((m[a.tier] = (m[a.tier] || 0) + 1), m), {}),
      by_source: articles.reduce((m, a) => ((m[a.sourceId] = (m[a.sourceId] || 0) + 1), m), {}),
    },
    feed_health: health,
    articles,
  };

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2));

  const okFeeds = health.filter((h) => h.ok).length;
  console.log(`[harvest] ${articles.length} articles from ${okFeeds}/${health.length} working feeds -> ${OUT}`);
  for (const h of health.filter((x) => !x.ok)) console.log(`  [dead] ${h.source} ${h.url} — ${h.error}`);
}

main().catch((e) => { console.error('[harvest] fatal', e); process.exit(1); });
