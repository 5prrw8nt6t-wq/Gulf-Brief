// A small, dependency-free RSS 2.0 / Atom / RDF parser.
// Deliberately tolerant: feeds break, and a broken feed must never stop the run.

const TAG = (xml, name) => {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i');
  const m = xml.match(re);
  return m ? m[1] : '';
};

const ATTR = (xml, name, attr) => {
  const re = new RegExp(`<${name}\\b[^>]*\\b${attr}\\s*=\\s*["']([^"']*)["'][^>]*>`, 'i');
  const m = xml.match(re);
  return m ? m[1] : '';
};

function decode(s) {
  if (!s) return '';
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDate(s) {
  if (!s) return null;
  const t = Date.parse(decode(s));
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** Split a feed body into its item/entry blocks, whatever dialect it speaks. */
function itemBlocks(xml) {
  const out = [];
  for (const re of [/<item\b[\s\S]*?<\/item>/gi, /<entry\b[\s\S]*?<\/entry>/gi]) {
    const found = xml.match(re);
    if (found && found.length) { out.push(...found); break; }
  }
  return out;
}

function entryLink(block) {
  // RSS <link>url</link>; Atom <link href="url" rel="alternate"/>
  const plain = decode(TAG(block, 'link'));
  if (plain && /^https?:/i.test(plain)) return plain;
  const alts = block.match(/<link\b[^>]*>/gi) || [];
  for (const tag of alts) {
    const rel = (tag.match(/\brel\s*=\s*["']([^"']*)["']/i) || [])[1];
    const href = (tag.match(/\bhref\s*=\s*["']([^"']*)["']/i) || [])[1];
    if (href && (!rel || rel === 'alternate')) return decode(href);
  }
  return decode(ATTR(block, 'link', 'href')) || decode(TAG(block, 'guid'));
}

export function parseFeed(xml) {
  if (!xml || typeof xml !== 'string') return [];
  const blocks = itemBlocks(xml);
  const items = [];
  for (const b of blocks) {
    const title = decode(TAG(b, 'title'));
    const link = entryLink(b);
    if (!title || !link) continue;
    const summary = decode(
      TAG(b, 'description') || TAG(b, 'summary') ||
      TAG(b, 'content:encoded') || TAG(b, 'content'),
    ).slice(0, 1200);
    const published = parseDate(
      TAG(b, 'pubDate') || TAG(b, 'published') || TAG(b, 'updated') ||
      TAG(b, 'dc:date') || TAG(b, 'date'),
    );
    items.push({ title, link, summary, published });
  }
  return items;
}

/** Fetch with a timeout and a plain, honest User-Agent. Never throws. */
export async function fetchText(url, { timeout = 20000, label = url } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      headers: {
        // Generic client name. No personal details ever go out in a header.
        'user-agent': 'daily-brief-bot/1.0 (+static site generator; RSS reader)',
        accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, application/json;q=0.9, */*;q=0.8',
        'accept-language': 'en',
      },
    });
    if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}`, label };
    const text = await res.text();
    return { ok: true, status: res.status, text, label };
  } catch (err) {
    return { ok: false, status: 0, error: String(err?.name === 'AbortError' ? 'timeout' : err?.message || err), label };
  } finally {
    clearTimeout(timer);
  }
}
