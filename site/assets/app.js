/* Reads an edition JSON and renders it. No build step, no framework. */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const state = { edition: null, lang: 'en', filter: 'all', selected: null, globeReady: false };

  const L = (obj) => {
    if (!obj) return null;
    return obj[state.lang] || obj.en || obj.ar || null;
  };

  const CAT_KEY = { oman: 'catOman', middle_east: 'catMiddleEast', world: 'catWorld', economy: 'catEconomy' };
  const BADGE_ICON = { confirmed: '✓', developing: '◐', unconfirmed: '?' };

  // ───────────────────────────────── chrome ─────────────────────────────────
  function applyLang() {
    const html = document.documentElement;
    html.dataset.lang = state.lang;
    html.lang = state.lang;
    html.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach((el) => { el.innerHTML = window.t(el.dataset.i18n); });
    $$('[data-setlang]').forEach((b) => b.classList.toggle('is-on', b.dataset.setlang === state.lang));
    try { localStorage.setItem('brief-lang', state.lang); } catch {}
    window.dispatchEvent(new CustomEvent('brief:lang', { detail: state.lang }));
    if (state.edition) renderAll();
  }

  function fmtNum(v, unit, dp) {
    if (v == null) return '—';
    const n = Number(v);
    if (!Number.isFinite(n)) return String(v);
    const abs = Math.abs(n);
    // A figure published to one decimal reads as 1.0, not 1 — the precision is
    // part of what was published.
    const opts = Number.isInteger(dp)
      ? { minimumFractionDigits: dp, maximumFractionDigits: dp }
      : abs >= 1000 ? { maximumFractionDigits: 0 }
      : abs >= 100 ? { maximumFractionDigits: 1 }
      : { maximumFractionDigits: 2 };
    const s = new Intl.NumberFormat(state.lang === 'ar' ? 'ar-OM' : 'en-GB', opts).format(n);
    return unit ? `${s}<span class="unit">${esc(unit)}</span>` : s;
  }

  function fmtTime(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat(state.lang === 'ar' ? 'ar-OM' : 'en-GB',
        { timeZone: 'Asia/Muscat', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        .format(new Date(iso));
    } catch { return ''; }
  }

  function badge(conf) {
    return `<span class="badge badge-${esc(conf)}"><i aria-hidden="true">${BADGE_ICON[conf] || '•'}</i>${esc(window.t(conf))}</span>`;
  }

  function catPill(cat) {
    return `<span class="cat-pill"><i class="dot dot-${esc(cat)}"></i>${esc(window.t(CAT_KEY[cat] || 'catWorld'))}</span>`;
  }

  // ─────────────────────────────── markets strip ────────────────────────────
  function renderMarkets() {
    const rail = $('#markets');
    const list = state.edition.markets || [];
    rail.innerHTML = list.map((m) => {
      const label = state.lang === 'ar' && m.label_ar ? m.label_ar : m.label;
      if (!m.available) {
        return `<div class="q"><span class="q-label">${esc(label)}</span>`
          + `<a class="q-na" href="${esc(m.url)}" target="_blank" rel="noopener">${esc(window.t('unavailable'))} ↗</a></div>`;
      }
      const dir = m.change_pct == null ? 'flat' : m.change_pct > 0 ? 'up' : m.change_pct < 0 ? 'down' : 'flat';
      const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '–';
      const chg = m.change_pct == null ? ''
        : `<span class="q-chg ${dir}">${arrow} ${fmtNum(Math.abs(m.change_pct))}%</span>`;
      return `<div class="q"><span class="q-label">${esc(label)}</span>`
        + `<span class="q-val">${fmtNum(m.value, null, m.dp)}</span>${chg}</div>`;
    }).join('');
  }

  // ─────────────────────────────── Oman band ────────────────────────────────
  function sparkline(series, colour) {
    if (!series || series.length < 3) return '';
    const min = Math.min(...series), max = Math.max(...series);
    const span = (max - min) || 1;
    const pts = series.map((v, i) => {
      const x = (i / (series.length - 1)) * 100;
      const y = 24 - ((v - min) / span) * 20 - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    const lastX = 100, lastY = 24 - ((series[series.length - 1] - min) / span) * 20 - 2;
    return `<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true">`
      + `<polyline points="${pts}" fill="none" stroke="${colour}" stroke-width="2"`
      + ` stroke-linejoin="round" stroke-linecap="round" opacity="0.5" vector-effect="non-scaling-stroke"/>`
      + `<circle cx="${lastX}" cy="${lastY.toFixed(1)}" r="2.4" fill="${colour}"/></svg>`;
  }

  function renderOman() {
    const host = $('#oman-tiles');
    const brent = (state.edition.markets || []).find((m) => m.key === 'brent');
    const items = [];

    // Brent leads the band: it is the single number Oman's budget turns on.
    if (brent) items.push({ ...brent, lead: true, attribution: brent.source, official: false });
    items.push(...(state.edition.oman_indicators || []));

    host.innerHTML = items.map((x) => {
      const label = state.lang === 'ar' && x.label_ar ? x.label_ar : x.label;
      const unit = state.lang === 'ar' && x.unit_ar ? x.unit_ar : x.unit;
      const link = x.url
        ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.attribution || x.source || '')} ↗</a>`
        : esc(x.attribution || x.source || '');

      if (!x.available) {
        return `<div class="tile is-missing"><div class="tile-label">${esc(label)}</div>`
          + `<div class="tile-value">${esc(window.t('noFigure'))}</div>`
          + `<div class="tile-foot">${link}</div></div>`;
      }

      // Direction is only "good" or "bad" where the indicator says which way is good.
      let delta = '';
      if (x.change_abs != null && x.change_abs !== 0) {
        const rising = x.change_abs > 0;
        const good = x.good === 'up' ? rising : x.good === 'down' ? !rising : null;
        const cls = good === null ? 'flat' : good ? 'up' : 'down';
        const arrow = rising ? '▲' : '▼';
        const since = x.previous_as_of ? ` (${esc(x.previous_as_of)})` : '';
        delta = `<div class="tile-delta ${cls}"><span aria-hidden="true">${arrow}</span>`
          + `${rising ? '+' : '−'}${fmtNum(Math.abs(x.change_abs), null, x.dp)}${since}</div>`;
      } else if (x.change_pct != null) {
        const cls = x.change_pct > 0 ? 'up' : x.change_pct < 0 ? 'down' : 'flat';
        const arrow = x.change_pct > 0 ? '▲' : x.change_pct < 0 ? '▼' : '–';
        delta = `<div class="tile-delta ${cls}"><span aria-hidden="true">${arrow}</span>${fmtNum(Math.abs(x.change_pct))}%</div>`;
      }

      const colour = x.good === 'down'
        ? (x.change_abs > 0 ? '#eb6263' : '#53c556')
        : (x.change_abs < 0 ? '#eb6263' : '#53c556');

      return `<div class="tile"><div class="tile-label">${esc(label)}</div>`
        + `<div class="tile-value">${fmtNum(x.value, unit, x.dp)}</div>`
        + delta
        + (x.trend ? sparkline(x.trend, x.change_abs == null ? '#5aa9ff' : colour) : '')
        + `<div class="tile-foot">${x.as_of ? esc(window.t('asOf')) + ' ' + esc(x.as_of) + ' · ' : ''}${link}</div></div>`;
    }).join('');
  }

  // ─────────────────────────────── story panel ──────────────────────────────
  function sourceChips(sources) {
    return sources.map((s) => {
      const name = state.lang === 'ar' && s.name_ar ? s.name_ar : s.name;
      const href = (s.links && s.links[0] && s.links[0].url) || null;
      const tag = s.tier === 'wire' ? `<span class="tag wire">wire</span>`
        : s.tier === 'state' ? `<span class="tag state">${esc(window.t('tierState').split(' (')[0])}</span>`
        : s.tier === 'official' ? `<span class="tag official">official</span>` : '';
      const inner = `${esc(name)}${s.country ? `<span class="cc">${esc(s.country)}</span>` : ''}${tag}`;
      return href
        ? `<a class="src" href="${esc(href)}" target="_blank" rel="noopener nofollow">${inner} ↗</a>`
        : `<span class="src">${inner}</span>`;
    }).join('');
  }

  function renderPanel() {
    const host = $('#story-panel');
    const s = (state.edition.stories || []).find((x) => x.id === state.selected);
    if (!s) {
      host.innerHTML = `<div class="panel-empty"><p>${esc(window.t('pickAStory'))}</p></div>`;
      return;
    }

    const disputed = (s.disputed || []).map((d) => `
      <div class="disputed">
        <h4>${esc(window.t('disputedLabel'))}</h4>
        <div class="disputed-point">${esc(L({ en: d.point_en, ar: d.point_ar }))}</div>
        <div class="versions">${(d.versions || []).map((v) => `
          <div class="version"><b>${esc(L({ en: v.who_en, ar: v.who_ar }))}</b>
          <span>${esc(L({ en: v.claim_en, ar: v.claim_ar }))}</span></div>`).join('')}</div>
      </div>`).join('');

    const official = (s.official_positions || []).map((o) => `
      <div class="official">
        <b>${esc(o.is_state_agency ? window.t('tierState') : window.t('officialLabel'))}</b>
        <b style="text-transform:none;letter-spacing:0;color:var(--ink);font-size:13px">${esc(L({ en: o.who_en, ar: o.who_ar }))}</b>
        ${esc(L({ en: o.statement_en, ar: o.statement_ar }))}
      </div>`).join('');

    const why = L(s.why_it_matters)
      ? `<div class="why"><b>${esc(window.t('whyItMatters'))}</b>${esc(L(s.why_it_matters))}</div>` : '';

    host.innerHTML = `
      <div class="panel-kicker">
        ${catPill(s.category)}${badge(s.confidence)}
        ${s.place && L(s.place) ? `<span>${esc(L(s.place))}</span>` : ''}
        ${s.first_reported ? `<span>${esc(window.t('firstReported'))} ${esc(fmtTime(s.first_reported))}</span>` : ''}
      </div>
      <h3>${esc(L(s.headline))}</h3>
      <p>${esc(L(s.summary) || '')}</p>
      ${why}
      ${disputed}
      ${official}
      ${s.unsummarised ? `<p class="review-flag">⚑ ${esc(window.t('unsummarisedFlag'))}</p>` : ''}
      ${s.needs_review ? `<p class="review-flag">⚑ ${esc(window.t('reviewFlag'))}: ${esc((s.language_flags || []).join(', '))}</p>` : ''}
      <div class="sources">
        <h4>${esc(window.t('sourcesLabel'))}</h4>
        <div class="src-row">${sourceChips(s.sources || [])}</div>
        <p class="conf-reason">${esc(typeof s.confidence_reason === 'string' ? s.confidence_reason : L(s.confidence_reason) || '')}</p>
        ${s.split_note ? `<p class="conf-reason">⚑ ${esc(L(s.split_note))}</p>` : ''}
        ${(s.headlines || []).length > 1 ? `<details class="headlines">
          <summary>${esc(window.t('whatEachSaid'))}</summary>
          <ul>${s.headlines.map((h) => `<li><b>${esc(h.source)}</b>${h.country ? ` <span class="cc">${esc(h.country)}</span>` : ''}
            <a href="${esc(h.url)}" target="_blank" rel="noopener noreferrer">${esc(h.title)}</a></li>`).join('')}</ul>
        </details>` : ''}
      </div>`;
  }

  // ─────────────────────────────── story list ───────────────────────────────
  function visibleStories() {
    const all = state.edition.stories || [];
    if (state.filter === 'all') return all;
    if (state.filter === 'economy') return all.filter((s) => s.category === 'economy' || s.economy_tag);
    return all.filter((s) => s.category === state.filter);
  }

  function renderList() {
    const host = $('#story-list');
    const list = visibleStories();
    if (!list.length) {
      host.innerHTML = `<li class="card" style="cursor:default"><p>${esc(window.t('noStories'))}</p></li>`;
      return;
    }
    host.innerHTML = list.map((s) => `
      <li class="card${s.id === state.selected ? ' is-active' : ''}" data-story-id="${esc(s.id)}"
          data-category="${esc(s.category)}" tabindex="0" role="button">
        <div class="card-top">${catPill(s.category)}${badge(s.confidence)}
          ${s.economy_tag && s.category !== 'economy' ? `<span class="cat-pill"><i class="dot dot-economy"></i>${esc(window.t('catEconomy'))}</span>` : ''}
        </div>
        <h3>${esc(L(s.headline))}</h3>
        <p>${esc((L(s.summary) || '').slice(0, 190))}${(L(s.summary) || '').length > 190 ? '…' : ''}</p>
        <div class="card-foot">
          ${s.place && L(s.place) ? `<span>${esc(L(s.place))}</span>` : ''}
          <span>${esc((s.sources || []).slice(0, 3).map((x) => state.lang === 'ar' && x.name_ar ? x.name_ar : x.name).join(' · '))}</span>
          ${s.first_reported ? `<span>${esc(fmtTime(s.first_reported))}</span>` : ''}
          ${s.needs_review ? `<span class="review-flag">⚑</span>` : ''}
        </div>
      </li>`).join('');

    $$('.card[data-story-id]', host).forEach((el) => {
      const pick = () => select(el.dataset.storyId, true);
      el.addEventListener('click', pick);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });

    if (state.globeReady) window.BriefGlobe.setStories(list);
  }

  function select(id, fly) {
    state.selected = id;
    renderPanel();
    $$('.card[data-story-id]').forEach((el) => el.classList.toggle('is-active', el.dataset.storyId === id));
    if (state.globeReady) {
      window.BriefGlobe.setActive(id);
      if (fly) {
        const s = (state.edition.stories || []).find((x) => x.id === id);
        if (s) window.BriefGlobe.flyTo(s);
      }
    }
  }

  // ─────────────────────────────── method panel ─────────────────────────────
  function renderRegistry() {
    const groups = [
      ['wire', 'tierWire'], ['mainstream', 'tierMainstream'], ['analysis', 'tierAnalysis'],
      ['regional', 'tierRegional'], ['local', 'tierLocal'], ['official', 'tierOfficial'],
      ['state', 'tierState'],
    ];
    const reg = state.edition.source_registry || [];
    $('#source-registry').innerHTML = groups.map(([tier, key]) => {
      const items = reg.filter((s) => s.tier === tier);
      if (!items.length) return '';
      return `<div class="reg-group"><b>${esc(window.t(key))}</b><div class="reg-items">`
        + items.map((s) => {
          const name = state.lang === 'ar' && s.name_ar ? s.name_ar : s.name;
          return `<a class="src" href="${esc(s.home)}" target="_blank" rel="noopener">`
            + `${esc(name)}<span class="cc">${esc(s.country)}</span></a>`;
        }).join('')
        + '</div>'
        + (items.some((s) => s.note) ? `<p class="reg-note">${items.filter((s) => s.note).map((s) => esc(s.name) + ': ' + esc(s.note)).join(' ')}</p>` : '')
        + '</div>';
    }).join('');
  }

  function renderHealth() {
    const h = state.edition.pipeline_health || {};
    const feeds = h.feeds || [];
    const rows = feeds.map((f) => `<tr><td>${esc(f.source)}</td>`
      + `<td class="${f.ok ? 'ok' : 'bad'}">${f.ok ? 'ok' : esc(f.error || 'failed')}</td>`
      + `<td>${f.count || 0}</td></tr>`).join('');
    $('#pipeline-health').innerHTML = `
      <strong>${esc(window.t('pipelineHeading'))}:</strong>
      ${h.feeds_ok ?? 0}/${h.feeds_total ?? 0} ${esc(window.t('feedsOk'))}
      ${state.edition.counts && state.edition.counts.harvested ? ` · ${state.edition.counts.harvested} articles harvested` : ''}
      ${state.edition.curation && state.edition.curation.model ? ` · curated by ${esc(state.edition.curation.model)}` : ''}
      ${state.edition.curation && state.edition.curation.mode === 'desk' ? ' · curated by hand at the desk, not by the scheduled model step' : ''}
      ${feeds.length ? `<details><summary>${esc(window.t('showDetail'))}</summary>
        <table><tbody>${rows}</tbody></table></details>` : ''}`;
  }

  function renderLegend() {
    $('#globe-legend').innerHTML = [
      ['middle_east', 'catMiddleEast'], ['world', 'catWorld'], ['oman', 'catOman'],
    ].map(([k, key]) => `<span class="lg"><i style="background:${window.BriefGlobe.CAT_COLOUR[k]}"></i>${esc(window.t(key))}</span>`).join('')
      + `<span class="lg"><i class="ring" style="border-color:${window.BriefGlobe.CAT_COLOUR.economy}"></i>${esc(window.t('legendEconomy'))}</span>`;
  }

  function renderAll() {
    // The live wire must not repeat what the brief already carries.
    window.dispatchEvent(new CustomEvent('brief:edition', { detail: state.edition }));
    renderFreshness();
    renderMarkets();
    renderOman();
    renderList();
    renderPanel();
    renderRegistry();
    renderHealth();
    renderLegend();
    $('#built-stamp').textContent = `${window.t('builtAt')}: ${state.edition.built_at_muscat || state.edition.edition_date}`;
    const note = state.edition.editors_note && L(state.edition.editors_note);
    const noteHost = $('#stories-h');
    if (note) noteHost.setAttribute('title', note);
  }

  // ─────────────────────────────── loading ──────────────────────────────────

  // ────────────────────────── staying current ──────────────────────────────
  // The page is static, but the file under it is rewritten by the scheduled
  // job. So the page asks for it again every ninety seconds and swaps the
  // edition in place when the build stamp changes — no reload, no lost scroll
  // position, and the reader is told how old what they are looking at is.
  const POLL_MS = 90000;

  function relTime(iso) {
    if (!iso) return '';
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (mins < 1) return window.t('justNow');
    if (mins < 60) return window.t('minsAgo').replace('{n}', fmtNum(mins, null, 0));
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return window.t('hoursAgo').replace('{n}', fmtNum(hrs, null, 0));
    return window.t('daysAgo').replace('{n}', fmtNum(Math.round(hrs / 24), null, 0));
  }

  function renderFreshness() {
    const el = $('#freshness');
    if (!el || !state.edition) return;
    const built = state.edition.built_at;
    const mins = built ? (Date.now() - Date.parse(built)) / 60000 : Infinity;
    el.className = 'freshness' + (mins > 180 ? ' is-stale' : '');
    el.innerHTML = `<span class="pulse"></span>${esc(window.t('updated'))} ${esc(relTime(built))}`
      + (mins > 180 ? ` <span class="stale-note">${esc(window.t('staleNote'))}</span>` : '');
  }

  async function checkForUpdate() {
    if (state.wanted && state.wanted !== 'latest') return;   // reader is in the archive
    try {
      const res = await fetch('data/latest.json', { cache: 'no-store' });
      if (!res.ok) return;
      const fresh = await res.json();
      if (!fresh.built_at || fresh.built_at === (state.edition && state.edition.built_at)) return;
      const keep = state.selected;
      state.edition = fresh;
      const stories = fresh.stories || [];
      state.selected = stories.some((x) => x.id === keep) ? keep : (stories[0] || {}).id || null;
      renderAll();
      if (state.globeReady) {
        window.BriefGlobe.setStories(visibleStories());
        window.BriefGlobe.setActive(state.selected);
      }
      const el = $('#freshness');
      if (el) { el.classList.add('did-update'); setTimeout(() => el.classList.remove('did-update'), 2200); }
    } catch { /* offline, or the file is mid-write; the next tick tries again */ }
  }

  async function loadEdition(dateOrLatest) {
    state.wanted = dateOrLatest;
    const url = dateOrLatest === 'latest' ? 'data/latest.json' : `data/editions/${dateOrLatest}.json`;
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`could not load edition (${res.status})`);
    state.edition = await res.json();
    const stories = state.edition.stories || [];
    const keep = state.restoreSelected && stories.some((x) => x.id === state.restoreSelected);
    state.selected = keep ? state.restoreSelected : stories[0]?.id || null;
    state.restoreSelected = null;
    renderAll();
    if (state.globeReady) {
      window.BriefGlobe.setStories(visibleStories());
      window.BriefGlobe.setActive(state.selected);
    }
  }

  async function loadArchive() {
    try {
      const res = await fetch('data/archive.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const { editions } = await res.json();
      const sel = $('#archive-select');
      sel.innerHTML = (editions || []).map((e, i) =>
        `<option value="${esc(e.date)}"${i === 0 ? ' selected' : ''}>${esc(e.date)}</option>`).join('');
      sel.addEventListener('change', () => loadEdition(sel.value).catch(showError));
    } catch {}
  }

  // A reader can export the page as Markdown, which copies the DOM. The list
  // shows only the current filter, so hand over the whole edition instead.
  addEventListener('claude:export', (e) => {
    if (!state.edition) return;
    const rows = (state.edition.stories || []).map((s) => ({
      Category: window.t(CAT_KEY[s.category]) || s.category,
      Confidence: s.confidence,
      Headline: L(s.headline),
      Summary: L(s.summary),
      'Why it matters': L(s.why_it_matters),
      When: s.latest_at || '',
      Sources: (s.sources || []).map((x) => `${x.name} (${x.country})`).join('; '),
      Links: (s.sources || []).map((x) => x.url).join(' '),
    }));
    try { e.detail.setRows('#story-list', rows); } catch {}
  });

  function showError(err) {
    $('#story-panel').innerHTML = `<div class="panel-empty"><p>${esc(err.message || String(err))}</p></div>`;
    console.error(err);
  }

  async function start(restore) {
    try { state.lang = localStorage.getItem('brief-lang') || 'en'; } catch {}
    if (restore && restore.lang) state.lang = restore.lang;
    if (restore && restore.filter) state.filter = restore.filter;
    applyLang();

    $$('[data-setlang]').forEach((b) => b.addEventListener('click', () => {
      state.lang = b.dataset.setlang;
      applyLang();
    }));
    $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      state.filter = b.dataset.filter;
      $$('[data-filter]').forEach((x) => x.classList.toggle('is-on', x === b));
      renderList();
    }));
    $('#globe-reset').addEventListener('click', () => window.BriefGlobe.recentre());

    // The globe is the hero but never a dependency: the brief renders without it.
    window.BriefGlobe.init($('#globe-mount'), { onSelect: (id) => select(id, false) })
      .then(() => {
        state.globeReady = true;
        renderLegend();
        if (state.edition) {
          window.BriefGlobe.setStories(visibleStories());
          window.BriefGlobe.setActive(state.selected);
        }
      })
      .catch((e) => {
        console.warn('globe unavailable:', e.message);
        $('#globe-fallback').hidden = false;
        $('#globe-legend').hidden = true;
        $('#globe-reset').hidden = true;
      });

    await loadArchive();

    if (restore && restore.selected) state.restoreSelected = restore.selected;
    $$('[data-filter]').forEach((x) => x.classList.toggle('is-on', x.dataset.filter === state.filter));
    const sel = $('#archive-select');
    const wanted = (restore && restore.edition) || 'latest';
    if (wanted !== 'latest' && sel && [...sel.options].some((o) => o.value === wanted)) sel.value = wanted;
    await loadEdition(wanted).catch(() => loadEdition('latest').catch(showError));

    renderFreshness();
    setInterval(renderFreshness, 30000);
    setInterval(checkForUpdate, POLL_MS);
    // Coming back to a tab left open overnight should not show yesterday.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });
  }

  // The page keeps its own state (language, filter, open story, chosen edition);
  // hand it back when a new version reloads the page under the reader.
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) {
    hot.snapshot(() => ({
      lang: state.lang,
      filter: state.filter,
      selected: state.selected,
      edition: state.wanted || 'latest',
    }));
  }

  function boot() {
    if (hot && hot.ready) hot.ready((d) => start(d || {}).catch(showError));
    else start((hot && hot.data) || {}).catch(showError);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
