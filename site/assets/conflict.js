/* The conflict map.
 *
 * One rule shapes every line of this file: the page may show where something was
 * reported, and may count reported transfers of control, but it may not imply a
 * line of control. So there are no filled polygons, no shaded territory and no
 * arrows sweeping across provinces — only points where something was reported,
 * and a tally the reader can check against the sources beside it.
 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const state = { data: null, theatre: null, lang: 'en', filter: 'all', globe: null, globeReady: false };

  /* Two sides to a hue each, from the three validated against this surface; every
   * other party is deliberately neutral grey, so the eye is not told there are
   * more teams than there are. */
  const ACTOR_COLOUR = {
    houthi: '#e76624', govt: '#338ced', stc: '#00a888', coalition: '#338ced',
    rsf: '#e76624', saf: '#338ced', joint_force: '#00a888',
    russia: '#e76624', ukraine: '#338ced', wagner: '#00a888',
  };
  const colourFor = (id) => ACTOR_COLOUR[id] || '#93a3c4';

  const L = (o) => (!o ? null : o[state.lang] || o.en || o.ar || null);
  const T = (k) => (window.t ? window.t(k) : k);

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.lang = state.lang;
    $$('[data-setlang]').forEach((b) => b.classList.toggle('is-on', b.dataset.setlang === state.lang));
    $$('[data-i18n]').forEach((el) => { const v = T(el.dataset.i18n); if (v && v !== el.dataset.i18n) el.textContent = v; });
    try { localStorage.setItem('brief-lang', state.lang); } catch {}
  }

  const fmtNum = (n) => new Intl.NumberFormat(state.lang === 'ar' ? 'ar-OM' : 'en-GB').format(n);

  function fmtDate(d) {
    if (!d) return '';
    try {
      return new Intl.DateTimeFormat(state.lang === 'ar' ? 'ar-OM' : 'en-GB',
        { day: 'numeric', month: 'short', timeZone: 'Asia/Muscat' }).format(new Date(d));
    } catch { return d; }
  }

  // ───────────────────────────────── theatres ────────────────────────────────
  function renderTabs() {
    $('#theatre-tabs').innerHTML = (state.data.theatres || []).map((t) => `
      <button type="button" data-theatre="${esc(t.key)}"
        class="${t.key === state.theatre.key ? 'is-on' : ''}">${esc(L(t.name))}</button>`).join('');
    $$('[data-theatre]').forEach((b) => b.addEventListener('click', () => {
      state.theatre = state.data.theatres.find((x) => x.key === b.dataset.theatre);
      state.filter = 'all';
      renderAll();
      if (state.globeReady) flyHome();
    }));
  }

  // ──────────────────────────────── the tally ────────────────────────────────
  function netWord(net) {
    return net > 0 ? T('netAhead') : net < 0 ? T('netBehind') : T('netLevel');
  }

  function dailyStrip(daily, days) {
    const max = Math.max(1, ...daily.map((v) => Math.abs(v)));
    return `<span class="dstrip" role="img" aria-label="${esc(T('dailyLabel'))}">${daily.map((v, i) => {
      const h = v === 0 ? 2 : Math.round((Math.abs(v) / max) * 16) + 3;
      const cls = v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
      const d = (days && days[i]) || '';
      return `<i class="${cls}" style="height:${h}px" title="${esc(d)}: ${v > 0 ? '+' : ''}${v}"></i>`;
    }).join('')}</span>`;
  }

  function weeklyBar(weekly) {
    const max = Math.max(1, ...weekly.map((v) => Math.abs(v)));
    return `<span class="wk" role="img" aria-label="${esc(T('weeklyLabel'))}">${weekly.map((v) => {
      const h = Math.round((Math.abs(v) / max) * 14) + 2;
      const cls = v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
      return `<i class="${cls}" style="height:${h}px"></i>`;
    }).join('')}</span>`;
  }

  function renderMomentum() {
    const t = state.theatre;
    const note = $('#momentum-note');
    const host = $('#momentum-table');
    const cav = $('#theatre-caveat');

    if (!t.available) {
      note.textContent = '';
      $('#today-line').textContent = '';
      host.innerHTML = `<div class="panel-empty">
        <p><strong>${esc(T('noData'))}</strong></p>
        <p class="why"><b>${esc(T('noDataWhy'))}:</b> ${esc(t.reason || '')}</p></div>`;
      cav.textContent = '';
      return;
    }

    note.textContent = T('momentumNote').replace('{days}', fmtNum(t.window_days));

    const today = t.transfers_today || 0;
    $('#today-line').innerHTML = today === 0
      ? `<b>${esc(T('todayHeading'))}:</b> ${esc(T('todayNone'))}`
      : `<b>${esc(T('todayHeading'))}:</b> ${(t.momentum || []).filter((m) => m.today)
          .map((m) => `<span class="today-chip" style="--c:${colourFor(m.actor_id)}">${esc(L(m.name))} ${m.today > 0 ? '+' : ''}${fmtNum(m.today)}</span>`)
          .join('') || esc(T('todayNone'))}`;

    const rows = (t.momentum || []).filter((m) => m.gains || m.losses || m.clashes);
    if (!rows.length) {
      host.innerHTML = `<div class="panel-empty"><p>${esc(T('noEvents'))}</p></div>`;
    } else {
      host.innerHTML = `<table class="tally"><thead><tr>
          <th>${esc(T('colActor'))}</th><th>${esc(T('colGains'))}</th>
          <th>${esc(T('colLosses'))}</th><th>${esc(T('colNet'))}</th>
          <th>${esc(T('colClashes'))}</th><th></th></tr></thead><tbody>
        ${rows.map((m) => `<tr>
          <td><span class="dot" style="background:${colourFor(m.actor_id)}"></span>${esc(L(m.name))}</td>
          <td>${fmtNum(m.gains)}</td>
          <td>${fmtNum(m.losses)}</td>
          <td class="${m.net > 0 ? 'net-up' : m.net < 0 ? 'net-down' : ''}"
              title="${esc(netWord(m.net))}">${m.net > 0 ? '+' : ''}${fmtNum(m.net)}</td>
          <td>${fmtNum(m.clashes)}</td>
          <td>${weeklyBar(m.weekly || [0, 0, 0, 0])}</td>
        </tr>
        <tr class="daily-row"><td colspan="6">
          ${dailyStrip(m.daily || [], t.days)}
          <span class="dstrip-note">${esc(T('last7'))} ${m.last_7 > 0 ? '+' : ''}${fmtNum(m.last_7 || 0)}</span>
        </td></tr>`).join('')}</tbody></table>`;
    }
    cav.textContent = L(t.caveat) || '';
  }

  // ──────────────────────────────── the events ───────────────────────────────
  function visibleEvents() {
    const all = state.theatre.events || [];
    if (state.filter === 'transfers') return all.filter((e) => e.transfer);
    if (state.filter === 'battles') return all.filter((e) => e.event_type === 'Battles' && !e.transfer);
    return all;
  }

  function renderFilters() {
    const defs = [['all', 'filterAll'], ['transfers', 'filterTransfers'], ['battles', 'filterBattles']];
    $('#event-filters').innerHTML = defs.map(([k, s]) =>
      `<button type="button" data-filter="${k}" class="${k === state.filter ? 'is-on' : ''}">${esc(T(s))}</button>`).join('');
    $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      state.filter = b.dataset.filter;
      renderFilters(); renderEvents(); pushMarkers();
    }));
  }

  function actorName(id) {
    const m = (state.theatre.momentum || []).find((x) => x.actor_id === id);
    return m ? L(m.name) : null;
  }

  /** The day's news placed in this theatre. Never conflict data, never counted. */
  function newsEvents() {
    return state.theatre.available ? [] : (state.theatre.news_events || []);
  }

  function renderNews() {
    const host = $('#event-list');
    const list = newsEvents();
    if (!list.length) {
      host.innerHTML = `<li class="card" style="cursor:default"><p>${esc(T('noEvents'))}</p></li>`;
      return;
    }
    host.innerHTML = `<li class="card news-note" style="cursor:default">
        <p>${esc(L(state.theatre.news_note) || '')}</p></li>`
      + list.slice(0, 60).map((e) => `
      <li class="card news-card" data-news-id="${esc(e.id)}" tabindex="0" role="button">
        <div class="card-top">
          <span class="pill pill-quiet">${esc(T('newsReport'))}</span>
          <span class="when">${esc(fmtDate(e.date))}</span>
        </div>
        <h3>${esc(L(e.headline) || '')}</h3>
        ${e.place ? `<p class="took">${esc(e.place)}</p>` : ''}
        ${(e.reported_by || []).length
          ? `<p class="src-line"><b>${esc(T('reportedBy'))}:</b> ${esc(e.reported_by.join(', '))}</p>` : ''}
      </li>`).join('');
    $$('[data-news-id]').forEach((el) => el.addEventListener('click', () => {
      const e = newsEvents().find((x) => x.id === el.dataset.newsId);
      if (e && state.globeReady) state.globe.pointOfView({ lat: e.lat, lng: e.lng, altitude: 0.5 }, 700);
    }));
  }

  function renderEvents() {
    const host = $('#event-list');
    const list = visibleEvents();
    if (!list.length) { renderNews(); return; }
    host.innerHTML = list.slice(0, 120).map((e) => {
      const gained = e.transfer ? actorName(e.gained_by) : null;
      const lost = e.transfer ? actorName(e.lost_by) : null;
      return `<li class="card" data-event-id="${esc(e.id)}" tabindex="0" role="button">
        <div class="card-top">
          ${e.transfer
            ? `<span class="pill" style="border-color:${colourFor(e.gained_by)};color:${colourFor(e.gained_by)}">
                 ▲ ${esc(gained || e.actor1 || '')}</span>`
            : `<span class="pill pill-quiet">${esc(e.sub_event_type || e.event_type || '')}</span>`}
          <span class="when">${esc(fmtDate(e.date))}</span>
        </div>
        <h3>${esc(e.place || '')}</h3>
        ${e.transfer && lost ? `<p class="took">${esc(T('tookFrom'))} ${esc(lost)}</p>` : ''}
        ${e.fatalities ? `<p class="fatal">${fmtNum(e.fatalities)} ${esc(T('fatalities'))}</p>` : ''}
        ${(e.reported_by || []).length
          ? `<p class="src-line"><b>${esc(T('reportedBy'))}:</b> ${esc(e.reported_by.join(', '))}</p>` : ''}
      </li>`;
    }).join('');
    $$('[data-event-id]').forEach((el) => el.addEventListener('click', () => {
      const e = (state.theatre.events || []).find((x) => x.id === el.dataset.eventId);
      if (e && state.globeReady) state.globe.pointOfView({ lat: e.lat, lng: e.lng, altitude: 0.5 }, 700);
    }));
  }

  // ───────────────────────────────── the globe ───────────────────────────────
  function markerEl(e) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = e.news ? 'mk mk-news' : e.transfer ? 'mk mk-transfer' : 'mk mk-battle';
    if (e.news) {
      b.title = `${(e.headline && (e.headline.en || e.headline.ar)) || ''} — ${T('newsReport')}`;
      return b;
    }
    b.style.setProperty('--mk', colourFor(e.transfer ? e.gained_by : null));
    if (!e.transfer) {
      const scale = Math.min(2.2, 1 + (e.fatalities || 0) / 40);
      b.style.setProperty('--mk-scale', scale.toFixed(2));
    }
    const who = e.transfer ? (actorName(e.gained_by) || e.actor1 || '') : '';
    b.setAttribute('aria-label', `${e.place || ''} — ${e.transfer ? who : (e.sub_event_type || '')}`);
    b.title = b.getAttribute('aria-label');
    b.addEventListener('click', () => {
      const card = $(`[data-event-id="${CSS.escape(e.id)}"]`);
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.focus(); }
    });
    return b;
  }

  function pushMarkers() {
    if (!state.globeReady) return;
    const coded = visibleEvents();
    // A news marker is drawn in the quiet style and carries no actor colour, so
    // it cannot be read as one side holding or taking anything.
    const list = coded.length
      ? coded.slice(0, 250)
      : newsEvents().map((e) => ({ ...e, news: true })).slice(0, 250);
    state.globe.htmlElementsData(list.filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lng)));
  }

  function resize() {
    if (!state.globe) return;
    const r = $('#globe-mount').getBoundingClientRect();
    if (r.width > 0 && r.height > 0) state.globe.width(r.width).height(r.height);
  }

  function flyHome() {
    const c = state.theatre.centre || { lat: 15, lng: 40, altitude: 0.9 };
    state.globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: c.altitude || 0.9 }, 900);
  }

  async function initGlobe() {
    const mount = $('#globe-mount');
    if (typeof window.Globe !== 'function') throw new Error('globe library not loaded');
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no WebGL context');

    let countries = { features: [] };
    try {
      const res = await fetch('vendor/countries-110m.geo.json');
      if (res.ok) countries = await res.json();
    } catch { /* outlines are decoration */ }

    state.globe = window.Globe()(mount)
      .backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true).atmosphereColor('#5aa9ff').atmosphereAltitude(0.17)
      .showGraticules(true)
      .polygonsData(countries.features)
      .polygonAltitude(0.006)
      .polygonCapColor(() => 'rgba(26, 38, 80, 0.72)')
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(() => 'rgba(122, 160, 220, 0.42)')
      .htmlElementVisibilityModifier((el, vis) => {
        el.style.opacity = vis ? '1' : '0';
        el.style.pointerEvents = vis ? 'auto' : 'none';
      })
      .htmlLat((d) => d.lat)
      .htmlLng((d) => d.lng)
      .htmlAltitude(0.012)
      .htmlElement(markerEl);

    const mat = state.globe.globeMaterial();
    mat.color = new (mat.color.constructor)('#0b1430');
    mat.emissive = new (mat.emissive.constructor)('#071024');
    mat.emissiveIntensity = 0.5;
    mat.shininess = 0.1;
    const ctrl = state.globe.controls();
    ctrl.enableZoom = true;
    ctrl.minDistance = 130;
    ctrl.maxDistance = 600;
    ctrl.autoRotate = false;          // a war map that spins away from you is a toy

    state.globeReady = true;
    resize();
    window.addEventListener('resize', resize, { passive: true });
    // The camera must be set after the canvas has its real size, or it frames
    // the wrong half of the world.
    const settle = () => {
      resize();
      const c = state.theatre.centre || { lat: 15, lng: 40, altitude: 1.1 };
      state.globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: c.altitude || 1.1 }, 0);
      pushMarkers();
    };
    settle();
    // The marker layer caches the canvas size and only re-tests which markers
    // face the camera when the camera moves. This page does not auto-rotate, so
    // without these the markers settle once, at the wrong size, and stay hidden.
    requestAnimationFrame(settle);
    setTimeout(settle, 300);
    setTimeout(settle, 900);
    state.globe.controls().addEventListener('change', () => {
      clearTimeout(state.nudge);
      state.nudge = setTimeout(pushMarkers, 120);
    });
  }

  function renderLegend() {
    const parties = (state.theatre.momentum || []).filter((m) => ACTOR_COLOUR[m.actor_id]).slice(0, 3);
    $('#globe-legend').innerHTML = parties.map((m) =>
      `<span><i class="lg-dot" style="background:${colourFor(m.actor_id)}"></i>${esc(L(m.name))}</span>`).join('')
      + `<span><i class="lg-tri"></i>${esc(T('filterTransfers'))}</span>`
      + `<span><i class="lg-dot lg-grey"></i>${esc(T('filterBattles'))}</span>`;
  }

  function renderAll() {
    applyLang();
    renderTabs();
    renderMomentum();
    renderFilters();
    renderEvents();
    renderLegend();
    pushMarkers();
    const a = state.data.attribution || {};
    $('#attribution').textContent = L(a) || '';
    const w = state.data.window || {};
    $('#conflict-health').textContent = w.from ? `${w.from} → ${w.to}` : '';
    $('#built-stamp').textContent = T('builtStamp').replace('{time}', state.data.built_at || '');
  }

  // ──────────────────────────────────── boot ─────────────────────────────────
  addEventListener('claude:export', (e) => {
    if (!state.theatre) return;
    const rows = (state.theatre.events || []).map((x) => ({
      Date: x.date,
      Place: x.place,
      Event: x.sub_event_type || x.event_type,
      'Changed hands': x.transfer ? 'yes' : 'no',
      'Taken by': x.transfer ? (actorName(x.gained_by) || x.actor1 || '') : '',
      'Taken from': x.transfer ? (actorName(x.lost_by) || x.actor2 || '') : '',
      'Reported killed': x.fatalities,
      'Reported by': (x.reported_by || []).join(', '),
    }));
    try { e.detail.setRows('#event-list', rows); } catch {}
  });

  async function start(restore) {
    try { state.lang = localStorage.getItem('brief-lang') || 'en'; } catch {}
    if (restore && restore.lang) state.lang = restore.lang;
    if (restore && restore.filter) state.filter = restore.filter;
    applyLang();

    $$('[data-setlang]').forEach((b) => b.addEventListener('click', () => {
      state.lang = b.dataset.setlang; renderAll();
    }));
    $('#globe-reset').addEventListener('click', () => state.globeReady && flyHome());

    const res = await fetch('data/conflict/latest.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`could not load the conflict data (${res.status})`);
    state.data = await res.json();
    state.theatre = (state.data.theatres || []).find((t) => t.key === (restore && restore.theatre))
      || (state.data.theatres || [])[0];
    if (!state.theatre) throw new Error('the conflict data carried no theatres');

    renderAll();
    initGlobe().catch((err) => {
      console.warn('map unavailable:', err.message);
      $('#globe-fallback').hidden = false;
      $('#globe-legend').hidden = true;
      $('#globe-reset').hidden = true;
    });
  }

  function fail(err) {
    $('#momentum-table').innerHTML = `<div class="panel-empty"><p>${esc(err.message || String(err))}</p></div>`;
    console.error(err);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) {
    hot.snapshot(() => ({ lang: state.lang, filter: state.filter, theatre: state.theatre && state.theatre.key }));
  }
  function boot() {
    if (hot && hot.ready) hot.ready((d) => start(d || {}).catch(fail));
    else start((hot && hot.data) || {}).catch(fail);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
