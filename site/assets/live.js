/* The live wire.
 *
 * The edition is rebuilt by a scheduled job, and GitHub delivers those runs
 * roughly every forty-five minutes however often the cron asks. Between builds
 * the page would otherwise show nothing new, which is the one thing a brief
 * must not do.
 *
 * So the page queries GDELT itself, from the reader's own browser. GDELT
 * indexes the wires and sends Access-Control-Allow-Origin: *, and because the
 * request comes from the reader rather than from a shared CI address it is not
 * rate-limited the way the build is. No server, no key, no account.
 *
 * What this is NOT: cross-checked. These are raw wire headlines, one source
 * each, unclustered and unsummarised. They are kept visually and structurally
 * apart from the edition, carry no confidence badge, and say plainly what they
 * are. The brief's two-source rule is applied by the build, not here, and
 * nothing in this file may imply otherwise.
 */
(() => {
  'use strict';

  const GDELT = 'https://api.gdeltproject.org/api/v2/doc/doc';
  const TICK_MS = 60000;      // one request a minute, cycling the queries
  const MAX_AGE_H = 12;
  const MAX_ITEMS = 40;

  // Restricted to approved outlets at the query itself, so the response cannot
  // carry a partisan or state outlet in the first place. The registry check
  // below is the second gate, not the first.
  const WIRES = 'domainis:reuters.com OR domainis:apnews.com OR domainis:bbc.com '
    + 'OR domainis:france24.com OR domainis:dw.com OR domainis:npr.org '
    + 'OR domainis:theguardian.com OR domainis:aljazeera.com';

  const QUERIES = [
    { id: 'middle_east', q: `(Iran OR Israel OR Gaza OR Lebanon OR Syria OR Iraq OR Yemen OR Houthi OR "Red Sea" OR "Strait of Hormuz") (${WIRES}) sourcelang:english` },
    { id: 'oman', q: `(Oman OR Omani OR Muscat OR Duqm OR Sohar OR Salalah OR "Vision 2040") sourcelang:english` },
    { id: 'economy', q: `(OPEC OR "oil price" OR Brent OR "central bank" OR inflation OR tariff) (${WIRES}) sourcelang:english` },
    { id: 'world', q: `(${WIRES}) sourcelang:english` },
  ];

  const state = {
    items: new Map(),     // url -> item
    registry: null,
    cursor: 0,
    lastOk: null,
    throttled: false,
    known: new Set(),     // urls already in today's edition
  };

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const T = (k) => (window.t ? window.t(k) : k);
  const lang = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en');

  const domainOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } };

  /** GDELT stamps are YYYYMMDDTHHMMSSZ. */
  function parseStamp(s) {
    if (!/^\d{8}T\d{6}Z$/.test(s || '')) return null;
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`;
  }

  function relTime(iso) {
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (mins < 1) return T('justNow');
    if (mins < 60) return T('minsAgo').replace('{n}', mins);
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return T('hoursAgo').replace('{n}', hrs);
    return T('daysAgo').replace('{n}', Math.round(hrs / 24));
  }

  async function loadRegistry() {
    try {
      const r = await fetch('data/sources.json', { cache: 'no-store' });
      state.registry = await r.json();
    } catch { state.registry = { allowed: {}, blocked: [] }; }
  }

  /** Which outlet published this, if it is one the brief accepts. */
  function outletFor(url) {
    const d = domainOf(url);
    if (!d || !state.registry) return null;
    if ((state.registry.blocked || []).some((b) => d === b || d.endsWith(`.${b}`))) return null;
    const a = state.registry.allowed || {};
    if (a[d]) return a[d];
    const key = Object.keys(a).find((k) => d === k || d.endsWith(`.${k}`));
    return key ? a[key] : null;
  }

  /** Everything the edition already carries, so the wire shows only what is newer. */
  function noteEdition(edition) {
    state.known = new Set();
    for (const s of (edition && edition.stories) || []) {
      for (const src of s.sources || []) {
        for (const l of src.links || []) if (l.url) state.known.add(l.url);
      }
      for (const h of s.headlines || []) if (h.url) state.known.add(h.url);
    }
    render();
  }

  async function tick() {
    if (document.hidden) return;
    const query = QUERIES[state.cursor % QUERIES.length];
    state.cursor += 1;
    const url = `${GDELT}?query=${encodeURIComponent(query.q)}`
      + '&mode=artlist&maxrecords=40&format=json&sort=datedesc&timespan=3h';
    let data;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) { state.throttled = true; render(); return; }
      const text = await res.text();
      // A throttled GDELT answers 200 with a plain-text scolding, not JSON.
      if (!text.trimStart().startsWith('{')) { state.throttled = true; render(); return; }
      data = JSON.parse(text);
    } catch { state.throttled = true; render(); return; }

    state.throttled = false;
    state.lastOk = new Date().toISOString();

    const cutoff = Date.now() - MAX_AGE_H * 3600000;
    for (const a of data.articles || []) {
      if (!a.url || !a.title) continue;
      if (state.known.has(a.url) || state.items.has(a.url)) continue;
      const outlet = outletFor(a.url);
      if (!outlet) continue;                       // not an approved outlet
      const seen = parseStamp(a.seendate);
      if (!seen || Date.parse(seen) < cutoff) continue;
      state.items.set(a.url, {
        url: a.url, title: a.title, seen, scope: query.id, outlet,
      });
    }

    // Newest first, trimmed, and nothing older than the window.
    const fresh = [...state.items.values()]
      .filter((i) => Date.parse(i.seen) >= cutoff)
      .sort((x, y) => Date.parse(y.seen) - Date.parse(x.seen))
      .slice(0, MAX_ITEMS);
    state.items = new Map(fresh.map((i) => [i.url, i]));
    render();
  }

  function render() {
    const host = document.getElementById('live-list');
    const stamp = document.getElementById('live-stamp');
    if (!host) return;

    if (stamp) {
      stamp.textContent = state.throttled
        ? T('liveThrottled')
        : state.lastOk ? `${T('liveChecked')} ${relTime(state.lastOk)}` : T('liveChecking');
      stamp.className = 'live-stamp' + (state.throttled ? ' is-throttled' : '');
    }

    const list = [...state.items.values()];
    if (!list.length) {
      host.innerHTML = `<li class="live-empty">${esc(T('liveEmpty'))}</li>`;
      return;
    }
    host.innerHTML = list.map((i) => `
      <li class="live-item">
        <a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a>
        <span class="live-meta">
          <span class="live-outlet">${esc(lang() === 'ar' ? i.outlet.name_ar : i.outlet.name)}</span>
          ${i.outlet.country ? `<span class="chip">${esc(i.outlet.country)}</span>` : ''}
          <span class="live-when">${esc(relTime(i.seen))}</span>
        </span>
      </li>`).join('');
  }

  function start() {
    loadRegistry().then(() => { tick(); });
    setInterval(tick, TICK_MS);
    setInterval(render, 30000);                       // keep the "N min ago" honest
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    window.addEventListener('brief:edition', (e) => noteEdition(e.detail));
    window.addEventListener('brief:lang', render);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
