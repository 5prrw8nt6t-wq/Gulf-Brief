// Stage 3 — the desk editor.
//
// The division of labour matters. Claude selects, summarises and translates. It does
// NOT decide how many sources a story has, what countries they are in, or what
// confidence badge it earns: that arithmetic is done in scripts/lib/cluster.mjs,
// in code, before the model is called, and it is re-stamped onto the output
// afterwards. The model cannot talk the pipeline into calling a rumour confirmed.
//
// A banned-word sweep runs over everything the model writes, in both languages, and
// the forbidden-vocabulary list is applied after the fact as well as in the prompt.

import './lib/proxy.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { clusterArticles, rankClusters, provenanceOf } from './lib/cluster.mjs';
import { SYSTEM_PROMPT, buildUserMessage } from './lib/prompt.mjs';
import { locate, coordsLookSane } from './lib/gazetteer.mjs';
import { muscatDate } from './lib/util.mjs';
import { BY_ID } from './lib/sources.mjs';

const RAW = process.env.RAW_OUT || 'build/raw.json';
const OUT = process.env.CURATED_OUT || 'build/curated.json';
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
const EFFORT = process.env.CLAUDE_EFFORT || 'medium';
const MAX_CLUSTERS = Number(process.env.MAX_CLUSTERS || 55);

// Words that must never appear in a summary, in either language. The prompt forbids
// them; this list enforces it. A story that still carries one is flagged for review
// rather than silently published with loaded language in it.
const BANNED_EN = [
  'brutal', 'brutally', 'slammed', 'blasted', 'crushing', 'devastating', 'vowed',
  'regime', 'terrorist', 'terrorists', 'freedom fighter', 'martyr', 'martyrs',
  'massacre', 'liberation', 'aggression', 'provocative', 'cowardly', 'heroic',
  'evil', 'atrocity', 'barbaric', 'thug', 'thugs', 'propaganda', 'puppet',
];
const BANNED_AR = [
  'وحشي', 'إرهابي', 'إرهابيين', 'شهيد', 'شهداء', 'مجزرة', 'بطولي', 'عدوان',
  'نظام الملالي', 'دمية', 'جبان', 'تحرير الأرض',
];
const SPECULATIVE_EN = [
  'could lead to', 'may escalate', 'threatens to', 'raises fears', 'is likely to',
  'experts warn', 'analysts fear', 'could spark', 'risks triggering',
];

function sweep(text, lang) {
  if (!text) return [];
  const t = text.toLowerCase();
  const hits = [];
  const list = lang === 'ar' ? BANNED_AR : [...BANNED_EN, ...SPECULATIVE_EN];
  for (const w of list) {
    const needle = lang === 'ar' ? w : w.toLowerCase();
    if (lang === 'ar' ? text.includes(needle) : t.includes(needle)) hits.push(w);
  }
  return hits;
}

// --------------------------------------------------------------- model call
async function askClaude(clusters, editionDate) {
  const client = new Anthropic(); // resolves ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN / ant profile
  const userMessage = buildUserMessage(clusters, editionDate);

  // Streaming because the output is long (20 stories, bilingual) and a non-streaming
  // request at this max_tokens would risk an HTTP timeout.
  //
  // Server-side refusal fallback is on deliberately: this brief routinely covers
  // armed conflict, and a safety decline on an unattended 06:30 cron job would mean
  // no edition at all. On a decline the same request is re-run on a fallback model
  // inside the same call.
  const base = {
    model: MODEL,
    max_tokens: 64000,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userMessage }],
    output_config: { effort: EFFORT },
  };

  let message;
  try {
    const stream = client.beta.messages.stream({
      ...base,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    message = await stream.finalMessage();
  } catch (err) {
    if (!(err instanceof Anthropic.BadRequestError)) throw err;
    // Fallbacks or the beta flag not available on this account/platform — the brief
    // matters more than the safety net. Retry plainly and say so in the output.
    console.warn(`[curate] server-side fallback unavailable (${err.message}); retrying without it`);
    const stream = client.messages.stream(base);
    message = await stream.finalMessage();
  }

  if (message.stop_reason === 'refusal') {
    const d = message.stop_details || {};
    throw new Error(`model declined the whole batch (category: ${d.category || 'unknown'})`);
  }
  if (message.stop_reason === 'max_tokens') {
    throw new Error('model output hit max_tokens — reduce MAX_CLUSTERS and retry');
  }

  const text = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return {
    text,
    usage: message.usage,
    model: message.model,
    fell_back: (message.usage?.iterations || []).some((i) => i.type === 'fallback_message'),
  };
}

/** Pull the JSON object out of the reply, whatever wrapping it arrived in. */
function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('no JSON object in model reply');
  return JSON.parse(candidate.slice(start, end + 1));
}

// -------------------------------------------- stub, for running without a key
// Produces a real, honest edition from the harvest alone: clustered, corroboration
// counted, badges assigned — but NOT summarised, and every story says so. This is
// what runs before you add an API key.
// Which feed carried a story says nothing about what the story is about: the
// Omani papers reprint the same wire football and the same Washington politics
// as everyone else. So read the text, and let the feed's beat break a tie only.
const OMAN_RE = /\b(oman|omani|muscat|salalah|sohar|duqm|nizwa|sultan haitham|msx|pdo\b|vision 2040)\b|عمان|مسقط|صلالة|صحار|الدقم/i;
const MIDEAST_RE = /\b(iran|iranian|tehran|israel|israeli|gaza|palestin|lebanon|beirut|hezbollah|syria|damascus|iraq|baghdad|yemen|houthi|sanaa|saudi|riyadh|qatar|doha|kuwait|bahrain|emirat|uae|abu dhabi|dubai|jordan|amman|hormuz|red sea)\b/i;
const ECON_RE = /\b(oil|crude|brent|opec|gas|lng|inflation|gdp|budget|deficit|surplus|imf|world bank|moody|fitch|s&p|rating|bond|tariff|trade deal|export|import|central bank|interest rate|economy|economic|investment|stock|shares|index)\b/i;

// The brief is for political, geopolitical and economic news. Wire feeds carry
// a great deal that is none of those. This drops a story only when it looks
// off-beat AND carries no political or economic signal at all, so "Gulf states
// boycott the tournament" or "the club's Saudi takeover" still come through.
const OFF_BEAT_RE = /\b(football|soccer|premier league|manchester united|liverpool|real madrid|barcelona|cricket|rugby|tennis|golf|olympic|formula one|f1 grand prix|nba|nfl|match|fixture|striker|goalkeeper|transfer window|box office|album|singer|actor|actress|celebrity|oscars|grammy|netflix|dies aged|obituary|horoscope|recipe|fashion week|dating|zodiac)\b/i;
const POLITICS_RE = /\b(government|minister|president|prime minister|parliament|election|vote|war|military|troops|army|airstrike|missile|drone|sanction|treaty|summit|diplomat|embassy|border|protest|strike|court|trial|arrest|killed|wounded|casualt|refugee|ceasefire|coup|nuclear|intelligence|security council|united nations|policy|law|legislation|visit|talks|agreement|deal)\b/i;

function offBeat(c) {
  const text = c.items.map((i) => `${i.title} ${i.summary || ''}`).join(' ');
  return OFF_BEAT_RE.test(text) && !POLITICS_RE.test(text) && !ECON_RE.test(text);
}

function stubCategory(c) {
  const text = c.items.map((i) => `${i.title} ${i.summary || ''}`).join(' ');
  const scope = c.items.map((i) => i.feedScope);
  if (OMAN_RE.test(text)) return 'oman';
  if (MIDEAST_RE.test(text)) return 'middle_east';
  if (ECON_RE.test(text)) return 'economy';
  // No subject matter decided it. Only now does the beat the feed sits on count,
  // and only where more than one outlet filed it under that beat.
  const n = (k) => scope.filter((x) => x === k).length;
  if (n('oman') > 1) return 'oman';
  if (n('middle_east') > 1) return 'middle_east';
  if (n('economy') > 1) return 'economy';
  return 'world';
}

function stubCurate(clusters) {
  // Best corroborated first, then most recent — not harvest order, which is
  // only the sequence the feeds happened to answer in.
  const onBeat = clusters.filter((c) => !offBeat(c));
  const ranked = [...onBeat].sort((a, b) => {
    const pa = a.provenance, pb = b.provenance;
    return (pb.country_count - pa.country_count)
      || (pb.independent_count - pa.independent_count)
      || (b.items.length - a.items.length)
      || String(b.seed.published || '').localeCompare(String(a.seed.published || ''));
  });
  // No API key means no editorial judgement, so there is no good reason to
  // throw away forty clustered stories to reach a tidy eighteen. Publish the
  // lot, up to a sane ceiling: the reader filters, and the globe can carry them.
  const picked = ranked.slice(0, Number(process.env.STUB_MAX_STORIES || 60));
  return {
    stories: picked.map((c) => {
      // No invented location. Where the gazetteer finds nothing the story goes
      // out unplaced: it keeps its card, and the globe simply has no marker for it.
      const loc = locate(`${c.seed.title} ${c.seed.summary || ''}`);
      const placeName = loc ? loc.place.replace(/\b[a-z]/g, (m) => m.toUpperCase()) : null;
      const scope = c.items.map((i) => i.feedScope);
      const category = stubCategory(c);
      return {
        cluster_id: c.id,
        headline_en: c.seed.title,
        headline_ar: c.seed.title,
        summary_en: 'Not summarised. This edition was built without an ANTHROPIC_API_KEY, so the '
          + 'headline below is the publisher\'s own wording, passed through unedited and unchecked.',
        summary_ar: 'لم يتم تلخيص هذا الخبر. صدرت هذه النشرة دون مفتاح واجهة برمجة التطبيقات، '
          + 'والعنوان أعلاه هو صياغة الناشر نفسه، منقولة دون تحرير أو تدقيق.',
        why_it_matters_en: null,
        why_it_matters_ar: null,
        category,
        economy_tag: scope.includes('economy'),
        place_en: placeName, place_ar: placeName,
        lat: loc ? loc.lat : null, lng: loc ? loc.lng : null,
        disputed: [], official_positions: [],
        unsummarised: true,
      };
    }),
    editors_note_en: 'This is a technical edition. The pipeline harvested, clustered and '
      + 'source-counted the day\'s reporting, but no summaries were written because no Claude '
      + 'API key is configured. Headlines are the publishers\' own.',
    editors_note_ar: 'هذه نشرة تقنية. جمع النظام أخبار اليوم وصنّفها وأحصى مصادرها، '
      + 'لكن لم تُكتب أي ملخصات لعدم توفر مفتاح واجهة برمجة التطبيقات. العناوين من صياغة الناشرين.',
  };
}

// --------------------------------------------------------------------- main
async function main() {
  const raw = JSON.parse(await fs.readFile(RAW, 'utf8'));
  const editionDate = raw.edition_date || muscatDate();

  const clusters = rankClusters(clusterArticles(raw.articles)).slice(0, MAX_CLUSTERS);
  console.log(`[curate] ${raw.articles.length} articles -> ${clusters.length} candidate clusters`);

  const hasKey = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const deskFile = process.env.CURATION_FILE || '';
  let parsed, meta;

  if (deskFile) {
    // Desk override: an editor's own selection, in the same shape the model returns.
    // It goes through every check below — neutrality sweep, coordinate check, and the
    // confidence badges, which are still computed from the sources and not from this file.
    parsed = JSON.parse(await fs.readFile(deskFile, 'utf8'));
    meta = { mode: 'desk', model: null, usage: null, fell_back: false, source_file: path.basename(deskFile) };
    console.log(`[curate] desk override: ${parsed.stories?.length || 0} stories from ${deskFile}`);
  } else if (!hasKey) {
    console.warn('[curate] no ANTHROPIC_API_KEY — building an unsummarised technical edition');
    parsed = stubCurate(clusters);
    meta = { mode: 'stub', model: null, usage: null, fell_back: false };
  } else {
    const r = await askClaude(clusters, editionDate);
    parsed = extractJson(r.text);
    meta = { mode: 'claude', model: r.model, usage: r.usage, fell_back: r.fell_back };
    console.log(`[curate] ${r.model} wrote ${parsed.stories?.length || 0} stories`
      + ` (in ${r.usage?.input_tokens} / out ${r.usage?.output_tokens} tokens`
      + `${r.fell_back ? ', served by a fallback model' : ''})`);
  }

  const byId = Object.fromEntries(clusters.map((c) => [c.id, c]));
  const stories = [];
  const rejected = [];

  for (const s of parsed.stories || []) {
    const c = byId[s.cluster_id];
    if (!c) { rejected.push({ cluster_id: s.cluster_id, reason: 'model invented a cluster id' }); continue; }
    if (!s.headline_en || !s.summary_en) { rejected.push({ cluster_id: s.cluster_id, reason: 'missing headline or summary' }); continue; }

    // --- neutrality sweep, both languages
    const flags = [
      ...sweep(s.headline_en, 'en'), ...sweep(s.summary_en, 'en'), ...sweep(s.why_it_matters_en, 'en'),
      ...sweep(s.headline_ar, 'ar'), ...sweep(s.summary_ar, 'ar'), ...sweep(s.why_it_matters_ar, 'ar'),
    ];

    // --- coordinates: trust, but verify against the gazetteer
    let lat = Number(s.lat), lng = Number(s.lng), coordSource = 'model';
    // Two different readings. The place name is the only one that may overrule a
    // coordinate; the headline is a last resort for supplying one, because a headline
    // routinely names a second country ("Ukraine says ... Crimean Bridge") and would
    // otherwise drag the marker to the wrong capital.
    const gPlace = locate(s.place_en || '');
    const g = gPlace || locate(s.headline_en || '');
    if (!coordsLookSane(lat, lng)) {
      if (g) { lat = g.lat; lng = g.lng; coordSource = 'gazetteer'; }
      // No coordinate we trust. Publish the story anyway, with none: the globe
      // skips it and the lists still carry it. Dropping real reporting because
      // we cannot pin it to a point would be the worse error.
      else { lat = null; lng = null; coordSource = 'unplaced'; }
    } else if (gPlace) {
      const g = gPlace;
      // More than ~550 km from the gazetteer's reading of the same place name: prefer ours.
      const dLat = Math.abs(lat - g.lat), dLng = Math.abs(lng - g.lng);
      if (dLat > 5 || dLng > 5) { lat = g.lat; lng = g.lng; coordSource = 'gazetteer (model coordinate disagreed)'; }
    }

    const category = ['oman', 'middle_east', 'economy', 'world'].includes(s.category) ? s.category : 'world';

    // A desk may remove a report the clustering wrongly swept in. The counts
    // are then recomputed from what is left, so a split can only ever lower
    // the corroboration, never raise it.
    let p = c.provenance;
    if (Array.isArray(s.drop_urls) && s.drop_urls.length) {
      const drop = new Set(s.drop_urls);
      const kept = c.items.filter((it) => !drop.has(it.link));
      if (kept.length && kept.length < c.items.length) {
        p = provenanceOf(kept);
        p.split_note = {
          en: `${c.items.length - kept.length} report(s) grouped here by the matcher were removed at the desk as a different story.`,
          ar: `أُزيل عند المكتب ${c.items.length - kept.length} من التقارير التي جمعها النظام هنا لأنها خبر مختلف.`,
        };
      }
    }

    stories.push({
      id: `${editionDate}-${c.id}`,
      cluster_id: c.id,
      headline: { en: s.headline_en, ar: s.headline_ar || s.headline_en },
      summary: { en: s.summary_en, ar: s.summary_ar || null },
      why_it_matters: { en: s.why_it_matters_en || null, ar: s.why_it_matters_ar || null },
      category,
      economy_tag: !!s.economy_tag || category === 'economy',
      place: { en: s.place_en || null, ar: s.place_ar || null },
      lat, lng, coord_source: coordSource,

      // ---- stamped from code, never from the model
      confidence: p.confidence,
      confidence_reason: p.confidence_reason,
      independent_count: p.independent_count,
      country_count: p.country_count,
      countries: p.countries,
      sources: p.organisations.map((o) => ({
        id: o.source_id, name: o.name,
        name_ar: BY_ID[o.source_id]?.name_ar || null,
        country: o.country, tier: o.tier,
        independent: o.independent,
        label: o.tier === 'state' ? 'government position'
             : o.tier === 'official' ? 'official figures / statement'
             : o.tier === 'wire' ? 'wire service' : null,
        links: o.links.slice(0, 3),
      })),
      headlines: p.headlines || [],
      split_note: p.split_note || null,
      first_reported: p.earliest,
      last_reported: p.latest,

      disputed: Array.isArray(s.disputed) ? s.disputed : [],
      official_positions: Array.isArray(s.official_positions) ? s.official_positions : [],

      unsummarised: !!s.unsummarised,
      language_flags: [...new Set(flags)],
      needs_review: flags.length > 0,
    });
  }

  // Oman first, then Middle East, then economy, then the world; corroborated above not.
  const catRank = { oman: 0, middle_east: 1, economy: 2, world: 3 };
  const confRank = { confirmed: 0, developing: 1, unconfirmed: 2 };
  stories.sort((a, b) =>
    (catRank[a.category] - catRank[b.category]) ||
    (confRank[a.confidence] - confRank[b.confidence]) ||
    (b.independent_count - a.independent_count));

  const payload = {
    edition_date: editionDate,
    curated_at: new Date().toISOString(),
    curation: meta,
    editors_note: { en: parsed.editors_note_en || null, ar: parsed.editors_note_ar || null },
    stories,
    rejected,
    counts: {
      published: stories.length,
      confirmed: stories.filter((s) => s.confidence === 'confirmed').length,
      developing: stories.filter((s) => s.confidence === 'developing').length,
      unconfirmed: stories.filter((s) => s.confidence === 'unconfirmed').length,
      flagged_for_review: stories.filter((s) => s.needs_review).length,
    },
  };

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2));
  console.log(`[curate] ${stories.length} published `
    + `(${payload.counts.confirmed} confirmed / ${payload.counts.developing} developing / ${payload.counts.unconfirmed} unconfirmed)`
    + `${payload.counts.flagged_for_review ? `, ${payload.counts.flagged_for_review} flagged for language review` : ''}`
    + ` -> ${OUT}`);
  for (const r of rejected) console.log(`  [dropped] ${r.cluster_id} — ${r.reason}`);
}

main().catch((e) => { console.error('[curate] fatal', e); process.exit(1); });
