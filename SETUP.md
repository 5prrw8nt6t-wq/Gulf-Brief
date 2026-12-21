# Setup

Three accounts, one key, about fifteen minutes. Hosting is GitHub Pages, so GitHub is the only
service you need beyond the API key.

---

## 1. Accounts you need

| Account | What for | Cost |
|---|---|---|
| **GitHub** — github.com | Holds the code, runs the 06:30 job, serves the site | Free |
| **Anthropic Console** — console.anthropic.com | The one paid thing: writing the summaries | ~$0.50–$2 a month |
| **Alpha Vantage** — alphavantage.co *(optional)* | Brent, WTI and gold prices | Free |

GDELT, the World Bank API, the ECB rates and every RSS feed are free and need no account, no
key and no sign-up. Alpha Vantage needs a free key but no card; skip it and the oil and gold
tiles simply read "no published figure".

---

## 2. The repository

If the repository already exists, skip to step 3.

```bash
cd gulf-brief
git init && git branch -M main
git add -A && git commit -m "Daily brief"
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

Keep it **private** if you prefer — GitHub Pages serves private repositories on the free plan
for personal accounts, and the published site is a separate, public URL either way. If you want
the *site* private too, that needs GitHub Enterprise; the simpler answer is to keep the URL to
yourself.

---

## 3. Your Anthropic API key

1. Go to **console.anthropic.com** and sign in. This is a Console account — separate from a
   claude.ai subscription, and a Claude Pro or Max plan does **not** include API credit.
2. **Billing → Add credits.** $5 is several months of this brief.
3. **API keys → Create key.** Name it `gulf-brief`. Copy it — it is shown once.

The key begins `sk-ant-`. It goes in exactly one place, in step 4. Never put it in a file in
the repository; `.gitignore` already excludes `.env`, but the real protection is not writing it
down there in the first place.

---

## 4. Where to paste the key

In your repository on GitHub:

> **Settings → Secrets and variables → Actions → New repository secret**

| Field | Value |
|---|---|
| Name | `ANTHROPIC_API_KEY` |
| Secret | your `sk-ant-…` key |

**Optional second secret** — for the oil and gold prices. Get the key at
**alphavantage.co/support/#api-key**: an email address, no card, instant. Then add it the same
way:

| Field | Value |
|---|---|
| Name | `ALPHAVANTAGE_API_KEY` |
| Secret | your Alpha Vantage key |

**Optional**, on the *Variables* tab beside it — only if you want to change the defaults:

| Name | Value | Effect |
|---|---|---|
| `CLAUDE_MODEL` | `claude-sonnet-5-5` | Cheaper, still strong. Default is `claude-opus-5-5`. |
| `CLAUDE_EFFORT` | `low` / `high` | How hard the model thinks. Default `medium`. |

---

## 5. Turn on Pages

> **Settings → Pages → Build and deployment → Source: GitHub Actions**

Pick the Actions source, not "Deploy from a branch". Nothing else on that page needs changing.

---

## 6. Let the job write to the repository

The daily run commits each edition into `data/` so the archive survives. Check:

> **Settings → Actions → General → Workflow permissions**
> → **Read and write permissions**

---

## 7. Run it once by hand

> **Actions → Daily brief → Run workflow**

Leave the inputs as they are and press the green button. It takes two to three minutes. When it
finishes:

* Open the run and read the **summary panel** at the bottom. It lists how many stories were
  published, the split between Confirmed / Developing / Unconfirmed, how many feeds answered,
  and anything that failed. Nothing is hidden from you.
* Your site is at `https://<you>.github.io/<repo>/`.

If you want to see the machinery work before adding the key, tick **"Harvest and build only"**
on that same Run workflow dialog. It produces a real edition with real sources and real badges,
and no summaries.

---

## 8. After that it runs itself

The cron is `30 2 * * *` UTC — **06:30 Asia/Muscat**, which does not shift, as Oman keeps no
daylight saving. GitHub may start a scheduled run a few minutes late when its queues are busy.

---

## Filling in the figures only you can fill in

Ratings and the in-year budget are not published free and machine-readable. Until you fill them
in, their tiles read "no published figure" — which is honest, and better than a stale number.

Edit `config/oman-indicators.json`:

```json
{
  "key": "sovereign_rating_fitch",
  "value": "BB+",
  "as_of": "2026-09-12",
  "outlook": "Stable"
}
```

Commit it; the next build picks it up. The daily brief will flag a story when a rating agency
acts or the Ministry of Finance publishes, so you know when to come back.

---

## When something breaks

| Symptom | Where to look |
|---|---|
| A feed stops answering | The run summary lists every dead feed with its error. Feeds move; edit the URL in `scripts/lib/sources.mjs`. |
| No stories published | The harvest found nothing — usually GDELT rate-limiting. Re-run; it is polite about pacing. |
| "model declined the whole batch" | A safety classifier declined. The job already asks for a server-side fallback model; if that is unavailable on your account the run fails rather than publish a half-edition. Re-run. |
| Site builds but is empty | Pages source is set to "Deploy from a branch" instead of "GitHub Actions". |
| Deploy fails on permissions | Step 6. |
| Costs more than expected | Set `CLAUDE_MODEL` to `claude-sonnet-5-5`, or lower `MAX_CLUSTERS`. |
| Oil and gold tiles say "no published figure" | `ALPHAVANTAGE_API_KEY` is not set, or its 25-a-day free limit was reached. |
| GDELT returns 429 | Its free rate limit. The harvester already retries three times; re-run the workflow. |
