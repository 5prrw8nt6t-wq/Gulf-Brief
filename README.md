# Daily Brief — Gulf, Middle East & Oman

A private daily intelligence briefing. A static site plus a scheduled job that rebuilds it
every morning at **06:30 Asia/Muscat (GST, UTC+4)**.

* **Hero** — a 3-D globe with a marker where each story happened, and a story panel beside it.
* **Oman economy band** — official figures, each with the date it was published and a link to
  the body that published it.
* **Filterable brief** — All / Middle East / World / Economy / Oman.
* **Archive** — every edition kept and browsable by date.
* **English and Arabic**, with right-to-left layout.

---

## The editorial rules, and where they live

The rules are enforced in **code**, not in a prompt, because a prompt can be talked out of
things. The language model selects stories, writes the summaries and translates them. It has
no vote on how well-sourced anything is.

| Rule | Enforced in |
|---|---|
| Two independent sources in **different countries** → `Confirmed` | `scripts/lib/cluster.mjs` → `provenanceOf()` |
| Two independent sources in **one** country → `Developing` | same |
| One source → `Single source, unconfirmed` | same |
| State news agencies can never corroborate | `independent: false` in `scripts/lib/sources.mjs` |
| Official bodies are figures and statements only | `tier: 'official'`, labelled in the UI |
| Partisan outlets, trackers and social posts are dropped before anything else | `BLOCKED_HOSTS` in `sources.mjs` |
| Loaded and speculative words are swept, in both languages | `sweep()` in `scripts/curate.mjs` |
| Disagreements are shown side by side, never averaged | prompt + the `disputed` block in the UI |
| Coordinates are checked against a gazetteer | `scripts/lib/gazetteer.mjs` |

A story the sweep still objects to is published with a visible **⚑ flagged for language
review** mark rather than quietly cleaned up.

---

## Sources, and what they cost

The three wire services are the backbone of the brief, and **none of them sells a feed a
private reader can buy**. Reuters Connect, AP's content API and AFP's API are enterprise
licences — five figures a year, with a contract and a sales call. Bloomberg has no public API
at any price; the FT has no API and a paywall.

So the brief reaches wire copy the legal way: **GDELT 2.0**, a free, keyless academic index
that reads the world's news feeds — including Reuters, AP and Bloomberg — and returns
headlines, publication times and links back to the publisher. It indexes; it does not
republish. Everything else is the publishers' own free RSS.

| Tier | Sources | Cost |
|---|---|---|
| Wire (via GDELT index) | Reuters, AP, AFP, Bloomberg | free |
| Wire-syndicating | France 24 (AFP), NPR (AP) | free RSS |
| Mainstream | BBC World, The Guardian, Deutsche Welle, Al Jazeera English | free RSS |
| Economics | FT, The Economist (headlines only — articles paywalled) | free RSS |
| Gulf | AGBI, Al-Monitor | free RSS |
| Oman | Times of Oman, Oman Observer, Muscat Daily | free RSS |
| Official | CBO, NCSI, Ministry of Finance, IMF, World Bank, OPEC, Fitch, Moody's, S&P | free |
| State (position only) | ONA, IRNA, SPA, WAM, Xinhua, TASS | never harvested |

**Running cost: one Claude API call a day**, roughly **$0.50–$2 a month**. Everything else is £0.

If you ever want fuller wire coverage, the honest upgrade path is a licensed aggregator —
NewsCatcher or Perigon, around $100–500 a month — not a cheaper tier of the wires themselves,
which does not exist.

---

## The numbers

Two different kinds, never mixed:

* **Markets strip** — Brent and WTI from Alpha Vantage, which republishes the **US Energy
  Information Administration's** own daily series; gold as XAU/USD; and EUR/USD from the
  **European Central Bank's** published reference rates, via Frankfurter (free, keyless).
* **Oman band** — the World Bank Indicators API (free, keyless, official): inflation, real GDP
  growth, the current account, exports as a share of GDP, and reserves. These are **annual**
  series and lag; the tile shows the year of the reading.

Three deliberate absences, each of which the page states rather than papers over:

* **MSX 30** — the Muscat exchange publishes no free machine-readable index feed. The strip
  says so and links to the exchange.
* **Government debt and the fiscal balance** — the World Bank carries no such series for Oman
  at all. They come from the Ministry of Finance's monthly bulletin, by hand.
* **Credit ratings** — no agency publishes a free API.

Those live in `config/oman-indicators.json` with their own as-of dates and read
**"no published figure"** until you fill them in. Nothing in this pipeline is ever estimated,
interpolated or carried forward.

> **A note on Stooq.** The obvious free keyless quote source used to be Stooq's CSV endpoint.
> It now serves a JavaScript bot check instead, so it is gone. Alpha Vantage's free tier needs
> a key — free, thirty seconds to get, 25 calls a day against the three this job makes. Without
> `ALPHAVANTAGE_API_KEY` the oil and gold tiles read "no published figure" and everything else
> still works.

---

## Running it

```bash
npm install
npm run brief          # harvest → numbers → curate → build
npm run serve          # http://localhost:8080
```

Stage by stage:

```bash
npm run fetch:news      # RSS + GDELT          → build/raw.json
npm run fetch:markets   # Stooq + World Bank   → build/markets.json
npm run curate          # Claude               → build/curated.json
npm run build           # → data/editions/YYYY-MM-DD.json, data/latest.json, dist/
```

Without `ANTHROPIC_API_KEY` the curate step still runs: it clusters, counts sources and assigns
badges, but writes no summaries and says so on every story. Useful for testing the pipeline;
not an edition to read.

### Environment

| Variable | Where | Default |
|---|---|---|
| `ANTHROPIC_API_KEY` | GitHub **Secret** — never in the repo | — |
| `ALPHAVANTAGE_API_KEY` | GitHub **Secret** (optional — oil and gold prices) | — |
| `CLAUDE_MODEL` | GitHub **Variable** (optional) | `claude-opus-5-5` |
| `CLAUDE_EFFORT` | GitHub **Variable** (optional) | `medium` |
| `WINDOW_HOURS` | workflow input | `36` |
| `MAX_CLUSTERS` | optional | `55` |

---

## Layout

```
.github/workflows/daily-brief.yml   the 06:30 GST cron and the Pages deploy
config/oman-indicators.json         figures only a human can fill in
scripts/
  fetch-news.mjs                    harvest
  fetch-markets.mjs                 prices and official indicators
  curate.mjs                        selection, summaries, translation, language sweep
  build.mjs                         edition JSON, archive, dist/
  vendor.mjs                        regenerates site/vendor/ from node_modules
  lib/sources.mjs                   the source registry — country, tier, independence
  lib/cluster.mjs                   clustering and the corroboration arithmetic
  lib/gazetteer.mjs                 place → coordinates
  lib/prompt.mjs                    the editorial instructions
site/                               the page; vendor/ is committed on purpose
data/editions/YYYY-MM-DD.json       the archive
```

`site/vendor/` holds globe.gl and the country outlines. They are committed so the published
page loads **nothing from a third-party CDN at runtime** — the brief cannot be broken, tracked
or silently changed by someone else's server. Run `npm run vendor` only when bumping them.

---

## Setup

See **[SETUP.md](SETUP.md)** — accounts, keys, and where each one goes.


---

## Behind a proxy

`scripts/lib/proxy.mjs` re-execs the fetching scripts with Node's `NODE_USE_ENV_PROXY` when
`HTTPS_PROXY` is set — Node's built-in `fetch` otherwise ignores it, and the failure looks like
DNS rather than a proxy problem. It is a no-op when no proxy is configured, which is the case
on GitHub Actions.

## A known rate limit

GDELT is free and asks for no more than one request every five seconds. The harvester paces
itself at eight and retries three times with a growing wait. From a shared or cloud IP you may
still see `HTTP 429`; a GitHub Actions runner gets its own address and rarely does.
