import { normTitle, buildIdf, articleSimilarity, salient } from './util.mjs';
import { BY_ID } from './sources.mjs';

/**
 * Group near-identical headlines. Deterministic, done in code — the model is
 * never asked to decide how many sources a story has, because that is the one
 * number the confidence badge rests on.
 */
export function clusterArticles(articles, threshold = 0.30) {
  const idf = buildIdf(articles);
  const cache = new Map();
  const clusters = [];
  for (const a of articles) {
    if (!normTitle(a.title)) continue;
    cache.set(a, salient(a));
    // Best match wins, not the first one over the line: a story often matches
    // two open clusters, and joining the wrong one splits the corroboration.
    let best = null, bestScore = threshold;
    for (const c of clusters) {
      let score = 0;
      for (const it of c.items) score = Math.max(score, articleSimilarity(a, it, idf, cache));
      if (score >= bestScore) { best = c; bestScore = score; }
    }
    if (best) best.items.push(a);
    else clusters.push({ id: `c${clusters.length + 1}`, seed: a, items: [a] });
  }
  for (const c of clusters) c.provenance = provenanceOf(c.items);
  return clusters;
}

/**
 * The corroboration accounting. This decides the confidence badge; the model
 * does not get a vote.
 *
 *   confirmed    >= 2 INDEPENDENT sources based in >= 2 DIFFERENT countries
 *   developing   >= 2 independent sources, but all from one country
 *   unconfirmed  one independent source, or nothing but official/state material
 */
export function provenanceOf(items) {
  const byOrg = new Map();
  for (const it of items) {
    const key = it.sourceId;
    if (!byOrg.has(key)) {
      byOrg.set(key, {
        source_id: key,
        name: it.sourceName,
        country: it.country || null,
        tier: it.tier,
        independent: it.independent === true,
        links: [],
        earliest: it.published || null,
      });
    }
    const rec = byOrg.get(key);
    if (!rec.links.find((l) => l.url === it.link)) {
      rec.links.push({ url: it.link, title: it.title, published: it.published || null });
    }
    if (it.published && (!rec.earliest || it.published < rec.earliest)) rec.earliest = it.published;
  }

  const orgs = [...byOrg.values()];
  const independent = orgs.filter((o) => o.independent);
  const countries = new Set(independent.map((o) => o.country).filter(Boolean));
  const official = orgs.filter((o) => o.tier === 'official');
  const state = orgs.filter((o) => o.tier === 'state');
  const unlisted = orgs.filter((o) => o.tier === 'unlisted' || o.tier === 'unknown');

  const cc = [...countries].join('، ');
  let confidence, confidence_reason;
  if (independent.length >= 2 && countries.size >= 2) {
    confidence = 'confirmed';
    confidence_reason = {
      en: `${independent.length} independent sources in ${countries.size} countries (${[...countries].join(', ')}).`,
      ar: `${independent.length} مصادر مستقلة في ${countries.size} دول (${cc}).`,
    };
  } else if (independent.length >= 2) {
    confidence = 'developing';
    confidence_reason = {
      en: `${independent.length} independent sources, all based in ${[...countries].join(', ') || 'one country'}`
        + ' — no second-country corroboration yet.',
      ar: `${independent.length} مصادر مستقلة، جميعها في ${cc || 'دولة واحدة'} — لا تأكيد من دولة ثانية حتى الآن.`,
    };
  } else if (independent.length === 1) {
    confidence = 'unconfirmed';
    confidence_reason = {
      en: `Single source, unconfirmed — only ${independent[0].name} reports it.`,
      ar: `مصدر واحد، غير مؤكَّد — لم ينقله سوى ${BY_ID[independent[0].source_id]?.name_ar || independent[0].name}.`,
    };
  } else {
    confidence = 'unconfirmed';
    confidence_reason = {
      en: 'No independent reporting — official or state material only.',
      ar: 'لا يوجد نقل مستقل — مواد رسمية أو حكومية فقط.',
    };
  }

  return {
    confidence, confidence_reason,
    // Each outlet's own headline, published under the story. Grouping two
    // reports as one event is a judgement, and a lexical one at that; showing
    // the headlines lets a reader catch a grouping the code got wrong instead
    // of taking the corroboration count on trust.
    headlines: items.slice(0, 8).map((it) => ({
      source: it.sourceName, country: it.country || null, title: it.title, url: it.link,
    })),
    independent_count: independent.length,
    country_count: countries.size,
    countries: [...countries],
    organisations: orgs.sort((a, b) => {
      const rank = (o) => ({ wire: 0, mainstream: 1, analysis: 2, regional: 3, local: 4, official: 5, state: 6 }[o.tier] ?? 7);
      return rank(a) - rank(b);
    }),
    has_official: official.length > 0,
    has_state: state.length > 0,
    unlisted_count: unlisted.length,
    earliest: orgs.map((o) => o.earliest).filter(Boolean).sort()[0] || null,
    latest: orgs.map((o) => o.earliest).filter(Boolean).sort().slice(-1)[0] || null,
  };
}

/** Rank clusters so the model only has to read the plausible candidates. */
export function rankClusters(clusters) {
  const score = (c) => {
    const p = c.provenance;
    let s = p.independent_count * 10 + p.country_count * 8;
    for (const o of p.organisations) {
      if (o.tier === 'wire') s += 12;
      else if (o.tier === 'mainstream') s += 6;
      else if (o.tier === 'analysis' || o.tier === 'regional') s += 4;
      else if (o.tier === 'local') s += 3;
    }
    if (c.items.some((i) => i.feedScope === 'oman')) s += 14;
    if (c.items.some((i) => i.feedScope === 'middle_east')) s += 8;
    if (c.items.some((i) => i.feedScope === 'economy')) s += 4;
    return s;
  };
  return clusters.map((c) => ({ ...c, score: score(c) })).sort((a, b) => b.score - a.score);
}
