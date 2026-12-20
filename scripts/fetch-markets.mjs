// Stage 2 — numbers.
//
// Two different things live here, and they are NEVER mixed in the output:
//   markets     – live-ish prices from Stooq (free, no key, delayed end-of-day).
//   indicators  – Oman macro readings from the World Bank Indicators API
//                 (free, no key, official, ANNUAL and therefore lagging).
//
// Anything we cannot fetch is emitted as {available:false} with a reason and the
// official URL. Nothing is ever estimated, interpolated or carried forward.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fetchText } from './lib/rss.mjs';

const OUT = process.env.MARKETS_OUT || 'build/markets.json';

// ----------------------------------------------------------------- Stooq
// CSV: symbol,date,time,open,high,low,close,volume
const STOOQ = 'https://stooq.com/q/l/?s=%S&f=sd2t2ohlcv&h&e=csv';

const INSTRUMENTS = [
  { key: 'brent', symbol: 'cb.f', label: 'Brent crude',  label_ar: 'خام برنت',      unit: 'USD/bbl', unit_ar: 'دولار/برميل', dp: 2,
    source: 'Stooq (ICE Brent front month)', url: 'https://stooq.com/q/?s=cb.f', why: 'Oman budget pivot' },
  { key: 'wti',   symbol: 'cl.f', label: 'WTI crude',    label_ar: 'خام غرب تكساس', unit: 'USD/bbl', unit_ar: 'دولار/برميل', dp: 2,
    source: 'Stooq (NYMEX WTI front month)', url: 'https://stooq.com/q/?s=cl.f' },
  { key: 'gold',  symbol: 'gc.f', label: 'Gold',         label_ar: 'الذهب',         unit: 'USD/oz',  unit_ar: 'دولار/أونصة', dp: 2,
    source: 'Stooq (COMEX gold front month)', url: 'https://stooq.com/q/?s=gc.f' },
  { key: 'usd',   symbol: 'dx.f', label: 'US dollar index', label_ar: 'مؤشر الدولار', unit: 'DXY', unit_ar: 'مؤشر', dp: 2,
    source: 'Stooq (ICE US Dollar Index)', url: 'https://stooq.com/q/?s=dx.f' },
];

function parseStooqCsv(csv) {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) return null;
  const head = lines[0].toLowerCase().split(',');
  const row = lines[1].split(',');
  const get = (name) => {
    const i = head.indexOf(name);
    return i === -1 ? null : row[i];
  };
  const close = parseFloat(get('close'));
  const open = parseFloat(get('open'));
  if (!Number.isFinite(close)) return null;
  return {
    close,
    open: Number.isFinite(open) ? open : null,
    date: get('date') || null,
    time: get('time') || null,
  };
}

async function fetchInstrument(inst) {
  const res = await fetchText(STOOQ.replace('%S', inst.symbol), { timeout: 20000, label: inst.key });
  const base = {
    key: inst.key, label: inst.label, label_ar: inst.label_ar, unit: inst.unit, unit_ar: inst.unit_ar || null,
    source: inst.source, url: inst.url, why: inst.why || null,
  };
  if (!res.ok) return { ...base, available: false, reason: res.error };
  const p = parseStooqCsv(res.text);
  if (!p) return { ...base, available: false, reason: 'no quote in response (market closed or symbol retired)' };
  const changeAbs = p.open != null ? p.close - p.open : null;
  return {
    ...base,
    available: true,
    value: Number(p.close.toFixed(inst.dp)),
    change_abs: changeAbs == null ? null : Number(changeAbs.toFixed(inst.dp)),
    change_pct: changeAbs == null || !p.open ? null : Number(((changeAbs / p.open) * 100).toFixed(2)),
    change_basis: 'session open to last',
    as_of: [p.date, p.time].filter(Boolean).join(' ') || null,
  };
}

// --------------------------------------------------------- Muscat exchange
// MSX publishes no free machine-readable index feed. We try its public endpoints
// and, failing that, say so plainly rather than print a number we cannot stand
// behind.
const MSX_CANDIDATES = [
  'https://www.msx.om/api/market/indices',
  'https://msx.om/api/market/indices',
];

async function fetchMsx() {
  const base = {
    key: 'msx30', label: 'MSX 30 index', label_ar: 'مؤشر بورصة مسقط 30', unit: 'points',
    source: 'Muscat Stock Exchange', url: 'https://www.msx.om/',
  };
  for (const url of MSX_CANDIDATES) {
    const res = await fetchText(url, { timeout: 15000, label: 'msx' });
    if (!res.ok) continue;
    try {
      const data = JSON.parse(res.text);
      const flat = JSON.stringify(data);
      const m = flat.match(/"(?:value|close|last|indexValue)"\s*:\s*"?(\d{3,5}(?:\.\d+)?)"?/i);
      if (m) {
        return { ...base, available: true, value: Number(m[1]), change_abs: null, change_pct: null,
                 as_of: new Date().toISOString().slice(0, 10), note: 'Parsed from MSX public endpoint.' };
      }
    } catch { /* not JSON — try the next candidate */ }
  }
  return {
    ...base, available: false,
    reason: 'MSX publishes no free machine-readable index feed. Read the close on the official site.',
  };
}

// ------------------------------------------------- World Bank indicators API
// Free, keyless, official. Annual series — the lag is shown, never hidden.
const WB = 'https://api.worldbank.org/v2/country/OMN/indicator';

const WB_INDICATORS = [
  { key: 'inflation', code: 'FP.CPI.TOTL.ZG', label: 'Inflation, consumer prices',
    label_ar: 'التضخم، أسعار المستهلك', unit: '% a year', unit_ar: '% سنويًا', dp: 1, good: 'down',
    attribution: 'World Bank / NCSI', url: 'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=OM' },
  { key: 'gdp_growth', code: 'NY.GDP.MKTP.KD.ZG', label: 'Real GDP growth',
    label_ar: 'نمو الناتج المحلي الحقيقي', unit: '% a year', unit_ar: '% سنويًا', dp: 1, good: 'up',
    attribution: 'World Bank / NCSI', url: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=OM' },
  { key: 'current_account', code: 'BN.CAB.XOKA.GD.ZS', label: 'Current account balance',
    label_ar: 'رصيد الحساب الجاري', unit: '% of GDP', unit_ar: '% من الناتج', dp: 1, good: 'up',
    attribution: 'World Bank / IMF', url: 'https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS?locations=OM' },
  { key: 'govt_debt', code: 'GC.DOD.TOTL.GD.ZS', label: 'Central government debt',
    label_ar: 'دين الحكومة المركزية', unit: '% of GDP', unit_ar: '% من الناتج', dp: 1, good: 'down',
    attribution: 'World Bank / Ministry of Finance', url: 'https://data.worldbank.org/indicator/GC.DOD.TOTL.GD.ZS?locations=OM' },
  { key: 'reserves', code: 'FI.RES.TOTL.CD', label: 'Total reserves',
    label_ar: 'إجمالي الاحتياطيات', unit: 'USD', dp: 1, good: 'up', scale: 1e9, scale_unit: 'USD bn', unit_ar: 'مليار دولار',
    attribution: 'World Bank / Central Bank of Oman', url: 'https://data.worldbank.org/indicator/FI.RES.TOTL.CD?locations=OM' },
];

async function fetchWorldBank(ind) {
  const url = `${WB}/${ind.code}?format=json&per_page=12&mrnev=6`;
  const base = {
    key: ind.key, label: ind.label, label_ar: ind.label_ar,
    unit: ind.scale_unit || ind.unit, unit_ar: ind.unit_ar || null, good: ind.good,
    attribution: ind.attribution, url: ind.url, official: true,
  };
  const res = await fetchText(url, { timeout: 25000, label: ind.key });
  if (!res.ok) return { ...base, available: false, reason: res.error };
  let rows;
  try { rows = JSON.parse(res.text)?.[1] || []; }
  catch { return { ...base, available: false, reason: 'unparseable response' }; }
  const series = rows
    .filter((r) => r && r.value != null)
    .map((r) => ({ year: Number(r.date), value: Number(r.value) }))
    .sort((a, b) => a.year - b.year);
  if (!series.length) return { ...base, available: false, reason: 'no observation published for Oman' };

  const scale = ind.scale || 1;
  const latest = series[series.length - 1];
  const prev = series[series.length - 2] || null;
  const v = latest.value / scale;
  const pv = prev ? prev.value / scale : null;
  return {
    ...base,
    available: true,
    value: Number(v.toFixed(ind.dp)),
    as_of: String(latest.year),
    previous: pv == null ? null : Number(pv.toFixed(ind.dp)),
    previous_as_of: prev ? String(prev.year) : null,
    change_abs: pv == null ? null : Number((v - pv).toFixed(ind.dp)),
    trend: series.map((s) => Number((s.value / scale).toFixed(ind.dp))),
    trend_years: series.map((s) => s.year),
    lag_note: 'Annual series. Latest published observation.',
  };
}

// ----------------------------------------------- things only a human can set
// Ratings and the in-year budget are not available free and machine-readable.
// They live in config/oman-indicators.json, each with its own as-of date, and are
// passed through untouched and clearly labelled. Nothing here is invented.
async function readManual() {
  try {
    const raw = await fs.readFile('config/oman-indicators.json', 'utf8');
    const cfg = JSON.parse(raw);
    return (cfg.manual_indicators || []).map((m) => ({
      ...m, official: true, manual: true,
      available: m.value != null && m.value !== '',
      reason: m.value == null || m.value === '' ? 'not yet filled in — see config/oman-indicators.json' : undefined,
    }));
  } catch {
    return [];
  }
}

async function main() {
  const [instruments, msx, wb, manual] = await Promise.all([
    Promise.all(INSTRUMENTS.map(fetchInstrument)),
    fetchMsx(),
    Promise.all(WB_INDICATORS.map(fetchWorldBank)),
    readManual(),
  ]);

  const payload = {
    fetched_at: new Date().toISOString(),
    markets: [...instruments, msx],
    oman_indicators: [...wb, ...manual],
  };

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2));

  const ok = [...payload.markets, ...payload.oman_indicators].filter((x) => x.available).length;
  const all = payload.markets.length + payload.oman_indicators.length;
  console.log(`[numbers] ${ok}/${all} figures available -> ${OUT}`);
  for (const x of [...payload.markets, ...payload.oman_indicators].filter((y) => !y.available)) {
    console.log(`  [missing] ${x.key} — ${x.reason}`);
  }
}

main().catch((e) => { console.error('[numbers] fatal', e); process.exit(1); });
