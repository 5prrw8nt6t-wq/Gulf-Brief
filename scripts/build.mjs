// Stage 4 — publish.
// Joins the curated stories to the day's figures, writes the dated edition into
// data/editions/, updates data/latest.json and data/archive.json, then assembles dist/.

import fs from 'node:fs/promises';
import path from 'node:path';
import { muscatDate, muscatStamp } from './lib/util.mjs';
import { SOURCES, BLOCKED_HOSTS } from './lib/sources.mjs';
import { THEATRES } from './lib/theatres.mjs';

const CURATED = process.env.CURATED_OUT || 'build/curated.json';
const MARKETS = process.env.MARKETS_OUT || 'build/markets.json';
const RAW = process.env.RAW_OUT || 'build/raw.json';
const CONFLICT = process.env.CONFLICT_OUT || 'build/conflict.json';
const DATA = 'data';
const DIST = 'dist';

const readJson = async (p, fallback = null) => {
  try { return JSON.parse(await fs.readFile(p, 'utf8')); } catch { return fallback; }
};

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

async function main() {
  const curated = await readJson(CURATED);
  if (!curated) throw new Error(`no curated data at ${CURATED} — run fetch-news then curate first`);
  const markets = await readJson(MARKETS, { markets: [], oman_indicators: [] });
  const raw = await readJson(RAW, { feed_health: [], counts: {} });

  const date = curated.edition_date || muscatDate();

  const edition = {
    schema: 1,
    edition_date: date,
    built_at: new Date().toISOString(),
    built_at_muscat: muscatStamp(),
    timezone: 'Asia/Muscat',
    editors_note: curated.editors_note,
    curation: curated.curation,
    counts: { ...curated.counts, harvested: raw.counts?.total ?? null },
    stories: curated.stories,
    markets: markets.markets,
    oman_indicators: markets.oman_indicators,
    // Shown in the site's "about the sources" panel so the reader can see the rules
    // the edition was built under rather than take them on trust.
    source_registry: SOURCES.map((s) => ({
      id: s.id, name: s.name, name_ar: s.name_ar, country: s.country,
      tier: s.tier, independent: s.independent, home: s.home, note: s.note || null,
    })),
    pipeline_health: {
      feeds_ok: (raw.feed_health || []).filter((h) => h.ok).length,
      feeds_total: (raw.feed_health || []).length,
      feeds: raw.feed_health || [],
      figures_missing: [...(markets.markets || []), ...(markets.oman_indicators || [])]
        .filter((x) => !x.available).map((x) => ({ key: x.key, reason: x.reason })),
    },
  };

  await fs.mkdir(path.join(DATA, 'editions'), { recursive: true });
  await fs.writeFile(path.join(DATA, 'editions', `${date}.json`), JSON.stringify(edition));
  await fs.writeFile(path.join(DATA, 'latest.json'), JSON.stringify(edition));

  // ---- archive index
  const files = (await fs.readdir(path.join(DATA, 'editions'))).filter((f) => f.endsWith('.json'));
  const archive = [];
  for (const f of files.sort().reverse()) {
    const e = await readJson(path.join(DATA, 'editions', f));
    if (!e) continue;
    archive.push({
      date: e.edition_date,
      stories: e.stories?.length || 0,
      confirmed: e.counts?.confirmed ?? null,
      lead: e.stories?.[0]?.headline?.en || null,
      lead_ar: e.stories?.[0]?.headline?.ar || null,
    });
  }
  await fs.writeFile(path.join(DATA, 'archive.json'), JSON.stringify({ editions: archive }, null, 2));

  // The live wire runs in the reader's browser and must apply the same editorial
  // rules as the pipeline: approved outlets only, state agencies excluded. Rather
  // than keep a second copy of the registry in page code, publish the registry.
  const domainOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } };
  const allowed = {};
  for (const s of SOURCES) {
    for (const d of [domainOf(s.home), ...(s.feeds || []).map((f) => domainOf(f.url))]) {
      if (d && !allowed[d]) {
        allowed[d] = {
          id: s.id, name: s.name, name_ar: s.name_ar || s.name,
          country: s.country || null, tier: s.tier, independent: s.independent === true,
        };
      }
    }
  }
  await fs.writeFile(path.join(DATA, 'sources.json'),
    JSON.stringify({ allowed, blocked: BLOCKED_HOSTS }));

  // ---- the conflict map's own dated file, written only when that stage ran
  const conflict = await readJson(CONFLICT);
  let conflictLine = 'conflict map not built';
  if (conflict) {
    // While ACLED is unavailable the theatres have nothing at all to show, which
    // tells the reader less than the day's own reporting already does. These are
    // news reports placed in the theatre, NOT coded conflict data: they carry no
    // actor, no transfer and no advance or retreat, and they are kept in a
    // separate field so nothing can mistake one for the other.
    const inBox = (b, lat, lng) => b
      && Number.isFinite(lat) && Number.isFinite(lng)
      && lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
    for (const t of conflict.theatres || []) {
      const def = THEATRES.find((x) => x.key === t.key) || {};
      const box = def.bbox;
      const names = def.mentions;
      const relevant = (st) => inBox(box, st.lat, st.lng)
        || (names && names.test(`${st.headline?.en || ''} ${st.summary?.en || ''} ${st.place?.en || ''}`));
      t.news_events = (edition.stories || [])
        .filter(relevant)
        .map((st) => ({
          id: st.id,
          date: (st.first_reported || '').slice(0, 10) || edition.edition_date,
          headline: st.headline,
          place: st.place ? st.place.en : null,
          lat: st.lat, lng: st.lng,
          confidence: st.confidence,
          reported_by: (st.sources || []).map((x) => x.name),
        }));
      t.news_note = {
        en: 'Reports from today\'s brief that fall inside this theatre. They are news '
          + 'coverage, not coded conflict data: no party is credited with taking or '
          + 'losing ground here, and nothing below counts towards an advance.',
        ar: 'تقارير من نشرة اليوم تقع داخل هذه الساحة. وهي تغطية إخبارية وليست بيانات '
          + 'نزاع مُرمَّزة: لا يُنسب إلى أي طرف كسب أرض أو خسارتها، ولا يُحتسب أي منها تقدّمًا.',
      };
    }
    const cdir = path.join(DATA, 'conflict');
    await fs.mkdir(cdir, { recursive: true });
    await fs.writeFile(path.join(cdir, `${conflict.edition_date || date}.json`), JSON.stringify(conflict));
    await fs.writeFile(path.join(cdir, 'latest.json'), JSON.stringify(conflict));
    const live = (conflict.theatres || []).filter((t) => t.available);
    const transfers = live.reduce((n, t) => n + (t.counts?.transfers || 0), 0);
    const news = (conflict.theatres || []).reduce((n, t) => n + (t.news_events?.length || 0), 0);
    conflictLine = `conflict map: ${live.length}/${(conflict.theatres || []).length} theatres, `
      + `${transfers} reported transfers, ${news} news reports placed`;
  }

  // ---- dist
  await fs.rm(DIST, { recursive: true, force: true });
  await copyDir('site', DIST);
  await copyDir(DATA, path.join(DIST, 'data'));
  await fs.writeFile(path.join(DIST, '.nojekyll'), '');

  console.log(`[build] edition ${date}: ${edition.stories.length} stories, `
    + `${edition.markets.filter((m) => m.available).length}/${edition.markets.length} market figures, `
    + `${archive.length} editions in the archive, ${conflictLine} -> ${DIST}/`);
}

main().catch((e) => { console.error('[build] fatal', e); process.exit(1); });
