#!/usr/bin/env node
/* Daily conflict picture for Yemen and Sudan.
 *
 * Source: ACLED (Armed Conflict Location & Event Data). It is the only free,
 * licensed, machine-readable record of georeferenced political violence that
 * codes a locality changing hands, which is what "who is advancing" means here.
 * Registration is free; the licence is not unlimited. See README.
 *
 * What this stage does NOT do: draw front lines or claim territory held. No free
 * source publishes verified control polygons for either war, and both are fought
 * in an information space thick with claims from the parties themselves. What is
 * published is a count of REPORTED transfers of control, with the reporting
 * behind each one, and it is labelled that way on the page.
 */
import './lib/proxy.mjs';
import fs from 'node:fs/promises';
import { THEATRES, TRANSFER_SUBTYPES, actorIdFor } from './lib/theatres.mjs';
import { muscatDate } from './lib/util.mjs';

const OUT = 'build/conflict.json';
const WINDOW_DAYS = Number(process.env.CONFLICT_WINDOW_DAYS || 30);
// Verified against the live service on 21 Dec 2026: api.acleddata.com does not
// resolve, which is why every build reported "fetch failed" rather than a
// refused login. The token endpoint is acleddata.com/oauth/token (a wrong
// password there answers invalid_grant) and reads are under /api.
const BASE = 'https://acleddata.com';

const iso = (d) => d.toISOString().slice(0, 10);

function windowDates(days) {
  const to = new Date();
  const from = new Date(to.getTime() - days * 86400000);
  return { from: iso(from), to: iso(to) };
}

/* ACLED has moved its authentication once already, and may again. Both forms are
 * tried rather than guessed at: an OAuth bearer token first, then the older
 * key-and-email query. Whichever answers, answers. */
async function acledAuth() {
  const token = process.env.ACLED_OAUTH_TOKEN;
  if (token) return { kind: 'bearer', token };

  const user = process.env.ACLED_USERNAME, pass = process.env.ACLED_PASSWORD;
  if (user && pass) {
    // scope=authenticated is required and is not optional: without it ACLED
    // issues a token happily and then answers every read with 403 "Access
    // denied", which looks exactly like an unapproved account.
    // acleddata.com/api-documentation/getting-started, read 21 Dec 2026.
    const body = new URLSearchParams({
      username: user, password: pass, grant_type: 'password',
      client_id: 'acled', scope: 'authenticated',
    });
    const res = await fetch(`${BASE}/oauth/token`, {
      method: 'POST', body,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });
    if (!res.ok) {
      // ACLED says why in the body, and the two causes need different fixes:
      // a wrong password, or an account that has not been approved yet.
      let detail = '';
      try {
        const j = await res.json();
        detail = j.error_description || j.message || j.error || '';
      } catch { /* a non-JSON body tells us nothing useful */ }
      throw new Error(`ACLED refused the login (HTTP ${res.status})${detail ? `: ${detail}` : ''}`);
    }
    const j = await res.json();
    if (!j.access_token) throw new Error('ACLED token response carried no access_token');
    // What ACLED actually granted, never the token itself. If the scope comes
    // back empty or narrower than asked for, the 403 on every read is the
    // account's permissions, not the request.
    console.log(`[conflict] ACLED token granted — type ${j.token_type || '?'},`
      + ` expires in ${j.expires_in || '?'}s, scope "${j.scope ?? '(none returned)'}"`);
    return { kind: 'bearer', token: j.access_token, scope: j.scope ?? null };
  }

  const key = process.env.ACLED_API_KEY, email = process.env.ACLED_EMAIL;
  if (key && email) return { kind: 'legacy', key, email };
  return null;
}

async function fetchTheatre(theatre, auth, { from, to }) {
  const params = new URLSearchParams({
    country: theatre.acled_country,
    event_date: `${from}|${to}`,
    event_date_where: 'BETWEEN',
    limit: '3000',
  });
  const headers = { accept: 'application/json' };
  if (auth.kind === 'bearer') headers.authorization = `Bearer ${auth.token}`;
  else { params.set('key', auth.key); params.set('email', auth.email); }

  const res = await fetch(`${BASE}/api/acled/read?${params}`, { headers });
  if (!res.ok) {
    // A 403 here is not a bad token — the login already succeeded. It is
    // usually the account's data access not being granted yet. ACLED says
    // which in the body, so pass that through rather than guessing.
    let detail = '';
    try {
      const t = await res.text();
      try { const j = JSON.parse(t); detail = j.message || j.error_description || j.error || ''; }
      catch { detail = t.slice(0, 160).replace(/\s+/g, ' ').trim(); }
    } catch { /* nothing readable */ }
    const hint = res.status === 403
      ? ' — the login worked, so this is the account\'s data access rather than the'
        + ' password: check at acleddata.com that the account is confirmed and its'
        + ' terms of use accepted'
      : '';
    throw new Error(`ACLED returned ${res.status} for ${theatre.acled_country}`
      + `${detail ? `: ${detail}` : ''}${hint}`);
  }
  const body = await res.json();
  if (body.error) throw new Error(`ACLED: ${body.error?.message || JSON.stringify(body.error)}`);
  const rows = body.data || [];
  if (!Array.isArray(rows)) throw new Error('ACLED response held no data array');
  return rows;
}

/* ---------------------------------------------------------------- arithmetic
 * Everything below is computed from the rows, in code. No model has a vote in
 * who is said to be advancing. */
export function digest(theatre, rows, windowDays) {
  const events = [];
  const tally = new Map();
  // One slot per day in the window, oldest first, so the page can answer
  // "who advanced today" and not only "who advanced this month".
  const days = [];
  for (let i = windowDays - 1; i >= 0; i--) {
    days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  }
  const dayIndex = new Map(days.map((d, i) => [d, i]));

  const bump = (id, field, n = 1) => {
    if (!id) return;
    if (!tally.has(id)) {
      tally.set(id, {
        actor_id: id, gains: 0, losses: 0, clashes: 0, fatalities: 0,
        weekly: [0, 0, 0, 0], daily: new Array(windowDays).fill(0),
      });
    }
    tally.get(id)[field] += n;
  };

  const now = Date.now();
  for (const r of rows) {
    const lat = Number(r.latitude), lng = Number(r.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const a1 = actorIdFor(theatre, r.actor1), a2 = actorIdFor(theatre, r.actor2);
    const transfer = TRANSFER_SUBTYPES.has(r.sub_event_type);
    const fatalities = Number(r.fatalities) || 0;

    if (transfer) {
      bump(a1, 'gains');
      bump(a2, 'losses');
      // Which of the last four weeks it fell in, newest week first.
      const age = (now - Date.parse(r.event_date)) / 86400000;
      const week = Math.min(3, Math.max(0, Math.floor(age / 7)));
      if (a1 && tally.has(a1)) tally.get(a1).weekly[week] += 1;
      if (a2 && tally.has(a2)) tally.get(a2).weekly[week] -= 1;
      const di = dayIndex.get(String(r.event_date).slice(0, 10));
      if (di !== undefined) {
        if (a1 && tally.has(a1)) tally.get(a1).daily[di] += 1;
        if (a2 && tally.has(a2)) tally.get(a2).daily[di] -= 1;
      }
    } else if (r.event_type === 'Battles') {
      bump(a1, 'clashes'); bump(a2, 'clashes');
    }
    bump(a1, 'fatalities', fatalities);

    if (transfer || fatalities >= 10 || r.event_type === 'Battles') {
      events.push({
        id: String(r.event_id_cnty || `${r.event_date}-${lat}-${lng}`),
        date: r.event_date,
        lat, lng,
        place: [r.location, r.admin2, r.admin1].filter(Boolean).join(', '),
        admin1: r.admin1 || null,
        event_type: r.event_type || null,
        sub_event_type: r.sub_event_type || null,
        transfer,
        gained_by: transfer ? a1 : null,
        lost_by: transfer ? a2 : null,
        actor1: r.actor1 || null,
        actor2: r.actor2 || null,
        fatalities,
        // ACLED's own sourcing for the row, so a reader can see who reported it.
        reported_by: (r.source || '').split(';').map((s) => s.trim()).filter(Boolean).slice(0, 4),
        source_scale: r.source_scale || null,
      });
    }
  }

  events.sort((a, b) => (b.transfer - a.transfer) || b.date.localeCompare(a.date) || (b.fatalities - a.fatalities));

  const momentum = [...tally.values()]
    .map((t) => {
      const actor = theatre.actors.find((a) => a.id === t.actor_id);
      return {
        ...t,
        name: actor.name,
        kind: actor.kind,
        net: t.gains - t.losses,
        // Newest week first, so the sparkline reads left-to-right oldest-to-newest.
        weekly: [...t.weekly].reverse(),
        daily: t.daily,
        today: t.daily[t.daily.length - 1] || 0,
        last_7: t.daily.slice(-7).reduce((a, b) => a + b, 0),
      };
    })
    .sort((a, b) => (b.net - a.net) || (b.gains - a.gains) || (b.clashes - a.clashes));

  const transfers = events.filter((e) => e.transfer).length;
  const todayKey = days[days.length - 1];
  const transfersToday = events.filter((e) => e.transfer && String(e.date).slice(0, 10) === todayKey).length;
  return {
    days,
    transfers_today: transfersToday,
    key: theatre.key,
    name: theatre.name,
    centre: theatre.centre,
    window_days: windowDays,
    events: events.slice(0, 400),
    events_total: events.length,
    momentum,
    counts: { rows: rows.length, transfers, battles: events.filter((e) => e.event_type === 'Battles').length },
    // Said on the page, in both languages, every day without exception.
    caveat: {
      en: transfers === 0
        ? `No transfer of control was reported anywhere in ${theatre.name.en} in the last ${windowDays} days. `
          + 'That means none was reported, not that none happened.'
        : `${transfers} transfers of control were reported in the last ${windowDays} days. `
          + 'This counts places reported as changing hands. It is not a measure of area held, '
          + 'and no front line is drawn, because no source publishes a verified one.',
      ar: transfers === 0
        ? `لم يُبلّغ عن أي تغيّر في السيطرة في ${theatre.name.ar} خلال الأيام ${windowDays} الماضية. `
          + 'وهذا يعني أنه لم يُبلّغ عن أي تغيّر، لا أنه لم يقع.'
        : `أُبلغ عن ${transfers} حالة تغيّر في السيطرة خلال الأيام ${windowDays} الماضية. `
          + 'ويُحصي هذا المواقع التي أُفيد بتبدّل السيطرة عليها، وهو ليس قياسًا للمساحة الخاضعة، '
          + 'ولا تُرسم أي خطوط تماس لعدم وجود مصدر ينشر خطًا موثقًا.',
    },
  };
}

async function main() {
  const { from, to } = windowDates(WINDOW_DAYS);
  let authError = null;
  const auth = await acledAuth().catch((e) => { authError = e.message; console.warn(`[conflict] ${e.message}`); return null; });

  // Which of the credential variables actually arrived. Names only, never
  // values: a secret whose name is misspelt in GitHub looks exactly like no
  // secret at all, and that is the likeliest reason this page stays empty.
  const CRED_NAMES = ['ACLED_OAUTH_TOKEN', 'ACLED_USERNAME', 'ACLED_PASSWORD', 'ACLED_API_KEY', 'ACLED_EMAIL'];
  const present = CRED_NAMES.filter((n) => (process.env[n] || '').trim() !== '');
  const credReport = present.length
    ? `Set: ${present.join(', ')}. Missing: ${CRED_NAMES.filter((n) => !present.includes(n)).join(', ')}.`
    : 'None of ACLED_OAUTH_TOKEN, ACLED_USERNAME, ACLED_PASSWORD, ACLED_API_KEY or ACLED_EMAIL reached the job.';
  console.log(`[conflict] credentials — ${credReport}`);

  const theatres = [];
  for (const t of THEATRES) {
    if (!auth) {
      theatres.push({
        key: t.key, name: t.name, centre: t.centre, window_days: WINDOW_DAYS,
        available: false,
        reason: authError
          ? `${authError} ${credReport}`
          : 'No ACLED credentials reached this build. Register free at '
              + 'acleddata.com/register, then add either ACLED_USERNAME and ACLED_PASSWORD, '
              + 'or ACLED_API_KEY and ACLED_EMAIL, under Settings -> Secrets and variables -> '
              + `Actions. ${credReport}`,
        events: [], momentum: [], counts: { rows: 0, transfers: 0, battles: 0 },
      });
      continue;
    }
    try {
      const rows = await fetchTheatre(t, auth, { from, to });
      theatres.push({ ...digest(t, rows, WINDOW_DAYS), available: true });
      console.log(`[conflict] ${t.name.en}: ${rows.length} rows, `
        + `${theatres.at(-1).counts.transfers} reported transfers of control`);
    } catch (e) {
      console.warn(`[conflict] ${t.name.en}: ${e.message}`);
      theatres.push({
        key: t.key, name: t.name, centre: t.centre, window_days: WINDOW_DAYS,
        available: false, reason: e.message,
        events: [], momentum: [], counts: { rows: 0, transfers: 0, battles: 0 },
      });
    }
  }

  const payload = {
    edition_date: muscatDate(),
    built_at: new Date().toISOString(),
    window: { from, to, days: WINDOW_DAYS },
    attribution: {
      en: 'Event data: ACLED (acleddata.com), used under its terms. ACLED codes events from '
        + 'reported sources; it does not verify claims of control independently.',
      ar: 'بيانات الأحداث: مشروع ACLED (acleddata.com)، وفق شروطه. يرمّز المشروع الأحداث من مصادر '
        + 'منشورة، ولا يتحقق بصورة مستقلة من ادعاءات السيطرة.',
      url: 'https://acleddata.com',
    },
    theatres,
  };

  await fs.mkdir('build', { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2));
  const live = theatres.filter((t) => t.available).length;
  console.log(`[conflict] ${live}/${theatres.length} theatres with data -> ${OUT}`);
}

if (process.env.CONFLICT_NO_MAIN !== "1") main().catch((e) => { console.error('[conflict] fatal', e); process.exit(1); });
