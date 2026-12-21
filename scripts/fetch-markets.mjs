// Stage 2 — numbers.
//
// Two different things live here, and they are NEVER mixed in the output:
//   markets     – live-ish prices from Stooq (free, no key, delayed end-of-day).
//   indicators  – Oman macro readings from the World Bank Indicators API
//                 (free, no key, official, ANNUAL and therefore lagging).
//
// Anything we cannot fetch is emitted as {available:false} with a reason and the
// official URL. Nothing is ever estimated, interpolated or carried forward.

import './lib/proxy.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fetchText } from './lib/rss.mjs';

const OUT = process.env.MARKETS_OUT || 'build/markets.json';

// ------------------------------------------------------------ oil & metals
// Stooq used to serve a free keyless CSV quote; it now puts a JavaScript bot check
// in front of its quote pages, so it is gone as a source. The remaining legal,
// free options for a daily oil print need a free API key.
//
// Alpha Vantage: free tier, 25 calls a day (this job uses three), and its BRENT and
// WTI series are the US Energy Information Administration's own. Without a key the
// tiles say so and link to the source rather than print a number.
const AV = 'https://www.alphavantage.co/query';
const AV_KEY = process.env.ALPHAVANTAGE_API_KEY || '';

const OIL = [
  { key: 'brent', fn: 'BRENT', label: 'Brent crude', label_ar: 'خام برنت',
    unit: 'USD/bbl', unit_ar: 'دولار/برميل', dp: 2, why: 'Oman budget pivot',
    source: 'Alpha Vantage (US Energy Information Administration series)',
    url: 'https://www.eia.gov/dnav/pet/hist/RBRTED.htm' },
  { key: 'wti', fn: 'WTI', label: 'WTI crude', label_ar: 'خام غرب تكساس',
    unit: 'USD/bbl', unit_ar: 'دولار/برميل', dp: 2,
    source: 'Alpha Vantage (US Energy Information Administration series)',
    url: 'https://www.eia.gov/dnav/pet/hist/RWTCD.htm' },
];

function noKey(base) {
  return { ...base, available: false,
    reason: 'no ALPHAVANTAGE_API_KEY set — free key at alphavantage.co/support/#api-key' };
}

async function fetchOil(inst) {
  const base = { key: inst.key, label: inst.label, label_ar: inst.label_ar,
                 unit: inst.unit, unit_ar: inst.unit_ar, source: inst.source,
                 url: inst.url, why: inst.why || null, dp: inst.dp };
  if (!AV_KEY) return noKey(base);
  const url = `${AV}?function=${inst.fn}&interval=daily&apikey=${encodeURIComponent(AV_KEY)}`;
  const res = await fetchText(url, { timeout: 25000, label: inst.key });
  if (!res.ok) return { ...base, available: false, reason: res.error };
  let data;
  try { data = JSON.parse(res.text); } catch { return { ...base, available: false, reason: 'unparseable response' }; }
  if (data.Note || data.Information) {
    return { ...base, available: false, reason: 'Alpha Vantage rate limit reached for today' };
  }
  const rows = (data.data || [])
    .filter((d) => d && d.value != null && d.value !== '.' && Number.isFinite(Number(d.value)))
    .slice(0, 30);
  if (!rows.length) return { ...base, available: false, reason: 'no observation published' };
  const latest = Number(rows[0].value);
  const prev = rows[1] ? Number(rows[1].value) : null;
  const changeAbs = prev == null ? null : latest - prev;
  return {
    ...base, available: true,
    value: Number(latest.toFixed(inst.dp)),
    change_abs: changeAbs == null ? null : Number(changeAbs.toFixed(inst.dp)),
    change_pct: changeAbs == null || !prev ? null : Number(((changeAbs / prev) * 100).toFixed(2)),
    change_basis: 'previous published close',
    as_of: rows[0].date || null,
    trend: rows.slice(0, 14).map((r) => Number(Number(r.value).toFixed(inst.dp))).reverse(),
  };
}

async function fetchGold() {
  const base = { key: 'gold', label: 'Gold', label_ar: 'الذهب', unit: 'USD/oz',
                 unit_ar: 'دولار/أونصة',
                 source: 'Alpha Vantage (XAU/USD)', url: 'https://www.lbma.org.uk/prices-and-data', dp: 2 };
  if (!AV_KEY) return noKey(base);
  const url = `${AV}?function=CURRENCY_EXCHANGE_RATE&from_currency=XAU&to_currency=USD`
            + `&apikey=${encodeURIComponent(AV_KEY)}`;
  const res = await fetchText(url, { timeout: 25000, label: 'gold' });
  if (!res.ok) return { ...base, available: false, reason: res.error };
  let data;
  try { data = JSON.parse(res.text); } catch { return { ...base, available: false, reason: 'unparseable response' }; }
  const r = data['Realtime Currency Exchange Rate'];
  const v = r && Number(r['5. Exchange Rate']);
  if (!Number.isFinite(v)) {
    return { ...base, available: false, reason: 'XAU not served on the free tier' };
  }
  return { ...base, available: true, value: Number(v.toFixed(2)),
           change_abs: null, change_pct: null, as_of: (r['6. Last Refreshed'] || '').slice(0, 10) };
}

// --------------------------------------------------------------------- FX
// Frankfurter serves the European Central Bank's published reference rates. Free,
// keyless, no terms to breach. Reported as EUR/USD, which is what it is — a made-up
// "dollar index" from one cross would be a number pretending to be an index.
// The rial is pegged, so the dollar is the rial: 1 USD = 0.3845 OMR, unchanged
// since 1986.
async function fetchFx() {
  const base = { key: 'eurusd', label: 'Euro / US dollar', label_ar: 'اليورو / الدولار',
                 unit: 'USD per EUR', unit_ar: 'دولار لكل يورو',
                 source: 'European Central Bank reference rate, via Frankfurter',
                 url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',
                 note: 'The Omani rial is pegged at 1 USD = 0.3845 OMR.', dp: 4 };
  const res = await fetchText('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD',
                              { timeout: 20000, label: 'eurusd' });
  if (!res.ok) return { ...base, available: false, reason: res.error };
  try {
    const d = JSON.parse(res.text);
    const v = d?.rates?.USD;
    if (!Number.isFinite(v)) return { ...base, available: false, reason: 'no rate in response' };
    return { ...base, available: true, value: Number(v.toFixed(4)),
             change_abs: null, change_pct: null, as_of: d.date || null };
  } catch { return { ...base, available: false, reason: 'unparseable response' }; }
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
  // The World Bank publishes no government-debt or fiscal-balance series for Oman.
  // Those two live in config/oman-indicators.json, from the Ministry of Finance.
  { key: 'exports', code: 'NE.EXP.GNFS.ZS', label: 'Exports of goods and services',
    label_ar: 'صادرات السلع والخدمات', unit: '% of GDP', unit_ar: '% من الناتج', dp: 1, good: 'up',
    attribution: 'World Bank / NCSI', url: 'https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS?locations=OM' },
  { key: 'reserves', code: 'FI.RES.TOTL.CD', label: 'Total reserves',
    label_ar: 'إجمالي الاحتياطيات', unit: 'USD', dp: 1, good: 'up', scale: 1e9, scale_unit: 'USD bn', unit_ar: 'مليار دولار',
    attribution: 'World Bank / Central Bank of Oman', url: 'https://data.worldbank.org/indicator/FI.RES.TOTL.CD?locations=OM' },
];

async function fetchWorldBank(ind) {
  const url = `${WB}/${ind.code}?format=json&per_page=12&mrnev=6`;
  const base = {
    key: ind.key, label: ind.label, label_ar: ind.label_ar,
    unit: ind.scale_unit || ind.unit, unit_ar: ind.unit_ar || null, good: ind.good, dp: ind.dp,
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
  // Alpha Vantage's free tier is rate-limited per minute, so the oil calls are
  // sequential; everything else can go at once.
  const oil = [];
  for (const inst of OIL) oil.push(await fetchOil(inst));
  const gold = await fetchGold();

  const [fx, msx, wb, manual] = await Promise.all([
    fetchFx(),
    fetchMsx(),
    Promise.all(WB_INDICATORS.map(fetchWorldBank)),
    readManual(),
  ]);

  const payload = {
    fetched_at: new Date().toISOString(),
    markets: [...oil, gold, fx, msx],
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
