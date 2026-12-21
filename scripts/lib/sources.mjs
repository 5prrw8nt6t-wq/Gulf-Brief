// Source registry.
//
// Every source carries the metadata the cross-checking rules need:
//   country     – ISO code of the ORGANISATION's home base. The two-source rule
//                 requires two sources from DIFFERENT countries, so this field
//                 is load-bearing, not decoration.
//   tier        – wire | mainstream | analysis | regional | local | official | state
//   independent – false for state-run agencies and official bodies. A source with
//                 independent:false can NEVER satisfy the corroboration rule; it is
//                 carried only as "the government's position" or as a hard number.
//
// Tier meanings
//   wire        the three agencies. Facts with least spin. No free public RSS since
//               Reuters retired its feeds in 2020 and AP never published one, so wire
//               copy is reached through GDELT's index of wire-syndicating outlets.
//   mainstream  broad, editorially independent news organisations.
//   analysis    economics and interpretation (FT, Bloomberg, Economist – headline
//               feeds only; their articles are paywalled).
//   regional    Gulf and Middle East specialists.
//   local       Omani press.
//   official    central banks, statistics offices, ministries, IFIs, rating agencies.
//               Hard numbers and official statements ONLY, always labelled.
//   state       state-run news agencies, any country. Government position only.

export const SOURCES = [
  // ---------------------------------------------------------------- wires
  {
    id: 'reuters', name: 'Reuters', name_ar: 'رويترز',
    country: 'GB', tier: 'wire', independent: true,
    home: 'https://www.reuters.com/',
    feeds: [],
    note: 'No public RSS since 2020. Reached via GDELT index and syndication.',
  },
  {
    id: 'ap', name: 'Associated Press', name_ar: 'أسوشيتد برس',
    country: 'US', tier: 'wire', independent: true,
    home: 'https://apnews.com/',
    feeds: [],
    note: 'No official public RSS. Reached via GDELT index and syndication (NPR, PBS).',
  },
  {
    id: 'afp', name: 'Agence France-Presse', name_ar: 'وكالة الصحافة الفرنسية',
    country: 'FR', tier: 'wire', independent: true,
    home: 'https://www.afp.com/en',
    feeds: [],
    note: 'No public RSS. Reached via GDELT index and syndication (France 24, RFI).',
  },

  // ----------------------------------------------- wire-syndicating outlets
  // These DO publish free, official RSS and carry large volumes of wire copy.
  // They are how the wires reach a free pipeline legally.
  {
    id: 'france24', name: 'France 24', name_ar: 'فرانس 24',
    country: 'FR', tier: 'mainstream', independent: true, carries: ['afp'],
    home: 'https://www.france24.com/en/',
    feeds: [
      { url: 'https://www.france24.com/en/middle-east/rss', scope: 'middle_east' },
      { url: 'https://www.france24.com/en/rss', scope: 'world' },
      { url: 'https://www.france24.com/en/business-tech/rss', scope: 'economy' },
      { url: 'https://www.france24.com/en/africa/rss', scope: 'world' },
    ],
  },
  {
    id: 'npr', name: 'NPR', name_ar: 'إن بي آر',
    country: 'US', tier: 'mainstream', independent: true, carries: ['ap'],
    home: 'https://www.npr.org/',
    feeds: [
      { url: 'https://feeds.npr.org/1004/rss.xml', scope: 'world' },
      { url: 'https://feeds.npr.org/1006/rss.xml', scope: 'economy' },
      { url: 'https://feeds.npr.org/1001/rss.xml', scope: 'world' },
      { url: 'https://feeds.npr.org/1014/rss.xml', scope: 'world' },
    ],
  },

  // ----------------------------------------------------------- mainstream
  {
    id: 'bbc', name: 'BBC World', name_ar: 'بي بي سي',
    country: 'GB', tier: 'mainstream', independent: true,
    home: 'https://www.bbc.com/news',
    feeds: [
      { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', scope: 'world' },
      { url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml', scope: 'middle_east' },
      { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', scope: 'economy' },
      { url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml', scope: 'world' },
      { url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml', scope: 'world' },
      { url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml', scope: 'world' },
      { url: 'https://feeds.bbci.co.uk/news/business/economy/rss.xml', scope: 'economy' },
    ],
  },
  {
    id: 'guardian', name: 'The Guardian', name_ar: 'الغارديان',
    country: 'GB', tier: 'mainstream', independent: true,
    home: 'https://www.theguardian.com/',
    feeds: [
      { url: 'https://www.theguardian.com/world/rss', scope: 'world' },
      { url: 'https://www.theguardian.com/world/middleeast/rss', scope: 'middle_east' },
      { url: 'https://www.theguardian.com/business/economics/rss', scope: 'economy' },
      { url: 'https://www.theguardian.com/world/oil/rss', scope: 'economy' },
      { url: 'https://www.theguardian.com/world/ukraine/rss', scope: 'world' },
      { url: 'https://www.theguardian.com/world/sudan/rss', scope: 'world' },
      { url: 'https://www.theguardian.com/world/yemen/rss', scope: 'world' },
    ],
  },
  {
    id: 'dw', name: 'Deutsche Welle', name_ar: 'دويتشه فيله',
    country: 'DE', tier: 'mainstream', independent: true,
    home: 'https://www.dw.com/en/',
    feeds: [
      { url: 'https://rss.dw.com/rdf/rss-en-world', scope: 'world' },
      { url: 'https://rss.dw.com/rdf/rss-en-bus', scope: 'economy' },
      { url: 'https://rss.dw.com/atom/rss-en-all', scope: 'world' },
    ],
  },
  {
    id: 'aljazeera', name: 'Al Jazeera English', name_ar: 'الجزيرة',
    country: 'QA', tier: 'mainstream', independent: true,
    home: 'https://www.aljazeera.com/',
    feeds: [
      { url: 'https://www.aljazeera.com/xml/rss/all.xml', scope: 'middle_east' },
      { url: 'https://www.aljazeera.com/economy/rss/', scope: 'economy' },
    ],
    note: 'Qatari state-funded but editorially separate. Counted as independent; '
        + 'Qatar-related stories should not rest on this source alone.',
  },

  // ------------------------------------------------------- analysis / econ
  {
    id: 'ft', name: 'Financial Times', name_ar: 'فاينانشال تايمز',
    country: 'GB', tier: 'analysis', independent: true,
    home: 'https://www.ft.com/',
    feeds: [
      { url: 'https://www.ft.com/rss/home', scope: 'economy' },
    ],
    note: 'Headline feed is free; articles are paywalled. No public API at any price.',
  },
  {
    id: 'economist', name: 'The Economist', name_ar: 'الإيكونوميست',
    country: 'GB', tier: 'analysis', independent: true,
    home: 'https://www.economist.com/',
    feeds: [
      { url: 'https://www.economist.com/finance-and-economics/rss.xml', scope: 'economy' },
      { url: 'https://www.economist.com/middle-east-and-africa/rss.xml', scope: 'middle_east' },
    ],
    note: 'Headline feed free; articles paywalled.',
  },
  {
    id: 'bloomberg', name: 'Bloomberg', name_ar: 'بلومبرغ',
    country: 'US', tier: 'analysis', independent: true,
    home: 'https://www.bloomberg.com/',
    feeds: [],
    note: 'No free RSS or public API. Terminal licence only. Reached via GDELT index.',
  },

  // --------------------------------------------------------------- regional
  {
    id: 'agbi', name: 'AGBI', name_ar: 'أرابيان غلف بزنس إنسايت',
    country: 'AE', tier: 'regional', independent: true,
    home: 'https://www.agbi.com/',
    feeds: [
      { url: 'https://www.agbi.com/feed/', scope: 'economy' },
    ],
  },
  {
    id: 'almonitor', name: 'Al-Monitor', name_ar: 'المونيتور',
    country: 'US', tier: 'regional', independent: true,
    home: 'https://www.al-monitor.com/',
    feeds: [
      { url: 'https://www.al-monitor.com/rss', scope: 'middle_east' },
    ],
    note: 'Partly paywalled.',
  },

  // ------------------------------------------------------------------ local
  {
    id: 'timesofoman', name: 'Times of Oman', name_ar: 'تايمز أوف عُمان',
    country: 'OM', tier: 'local', independent: true,
    home: 'https://timesofoman.com/',
    feeds: [
      // Verified 21 Dec 2026: /feeds/rss and /rss both 404; /feed is the live one.
      { url: 'https://timesofoman.com/feed', scope: 'oman' },
    ],
  },
  {
    id: 'omanobserver', name: 'Oman Observer', name_ar: 'عُمان أوبزرفر',
    country: 'OM', tier: 'local', independent: true,
    home: 'https://www.omanobserver.om/',
    feeds: [
      { url: 'https://www.omanobserver.om/feed/', scope: 'oman' },
    ],
  },
  {
    id: 'muscatdaily', name: 'Muscat Daily', name_ar: 'مسقط ديلي',
    country: 'OM', tier: 'local', independent: true,
    home: 'https://www.muscatdaily.com/',
    feeds: [
      { url: 'https://www.muscatdaily.com/feed/', scope: 'oman' },
    ],
  },

  // ----------------------------------------------------------------- official
  // Hard numbers and official statements only. independent:false — these can
  // never corroborate a claim, they can only BE the claim.
  {
    id: 'cbo', name: 'Central Bank of Oman', name_ar: 'البنك المركزي العُماني',
    country: 'OM', tier: 'official', independent: false,
    home: 'https://cbo.gov.om/', feeds: [],
  },
  {
    id: 'ncsi', name: 'NCSI Oman', name_ar: 'المركز الوطني للإحصاء والمعلومات',
    country: 'OM', tier: 'official', independent: false,
    home: 'https://www.ncsi.gov.om/', feeds: [],
  },
  {
    id: 'mof_om', name: 'Ministry of Finance (Oman)', name_ar: 'وزارة المالية',
    country: 'OM', tier: 'official', independent: false,
    home: 'https://www.mof.gov.om/', feeds: [],
  },
  {
    id: 'imf', name: 'IMF', name_ar: 'صندوق النقد الدولي',
    country: 'INT', tier: 'official', independent: false,
    home: 'https://www.imf.org/',
    feeds: [{ url: 'https://www.imf.org/en/News/RSS?language=eng', scope: 'economy' }],
  },
  {
    id: 'worldbank', name: 'World Bank', name_ar: 'البنك الدولي',
    country: 'INT', tier: 'official', independent: false,
    home: 'https://www.worldbank.org/',
    feeds: [], // indicators pulled from the free Indicators API instead
  },
  {
    id: 'opec', name: 'OPEC', name_ar: 'أوبك',
    country: 'INT', tier: 'official', independent: false,
    home: 'https://www.opec.org/', feeds: [],
  },
  {
    id: 'fitch', name: 'Fitch Ratings', name_ar: 'فيتش',
    country: 'US', tier: 'official', independent: false,
    home: 'https://www.fitchratings.com/entity/oman-90873166', feeds: [],
  },
  {
    id: 'moodys', name: "Moody's", name_ar: 'موديز',
    country: 'US', tier: 'official', independent: false,
    home: 'https://www.moodys.com/credit-ratings/Oman-Government-of-credit-rating-806318038', feeds: [],
  },
  {
    id: 'sp', name: 'S&P Global Ratings', name_ar: 'ستاندرد آند بورز',
    country: 'US', tier: 'official', independent: false,
    home: 'https://www.spglobal.com/ratings/en/', feeds: [],
  },

  // -------------------------------------------------------------- state wires
  // Carried so their claims can be ATTRIBUTED, never so they can confirm.
  {
    id: 'ona', name: 'Oman News Agency', name_ar: 'وكالة الأنباء العُمانية',
    country: 'OM', tier: 'state', independent: false,
    home: 'https://omannews.gov.om/', feeds: [],
  },
  { id: 'irna',  name: 'IRNA',  name_ar: 'إرنا',   country: 'IR', tier: 'state', independent: false, home: 'https://en.irna.ir/', feeds: [] },
  { id: 'spa',   name: 'SPA',   name_ar: 'واس',    country: 'SA', tier: 'state', independent: false, home: 'https://www.spa.gov.sa/en', feeds: [] },
  { id: 'wam',   name: 'WAM',   name_ar: 'وام',    country: 'AE', tier: 'state', independent: false, home: 'https://www.wam.ae/en', feeds: [] },
  { id: 'xinhua',name: 'Xinhua',name_ar: 'شينخوا', country: 'CN', tier: 'state', independent: false, home: 'https://english.news.cn/', feeds: [] },
  { id: 'tass',  name: 'TASS',  name_ar: 'تاس',    country: 'RU', tier: 'state', independent: false, home: 'https://tass.com/', feeds: [] },
];

export const BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s]));

/** Every RSS feed we will actually poll, flattened. */
export function allFeeds() {
  return SOURCES.flatMap((s) =>
    (s.feeds || []).map((f) => ({ ...f, sourceId: s.id, country: s.country, tier: s.tier })));
}

/**
 * Sources that may NEVER be used as sources at all — partisan outlets, opinion
 * aggregators, conflict-tracker accounts. Matched against article hostnames and
 * dropped before anything else happens.
 */
export const BLOCKED_HOSTS = [
  // state wires: carried only when explicitly attributed, never harvested
  'irna.ir', 'presstv.ir', 'mehrnews.com', 'tasnimnews.com', 'farsnews.ir',
  'sana.sy', 'almasdarnews.com',
  'spa.gov.sa', 'wam.ae', 'qna.org.qa', 'bna.bh', 'kuna.net.kw', 'omannews.gov.om',
  'xinhuanet.com', 'news.cn', 'tass.com', 'tass.ru', 'rt.com', 'sputniknews.com',
  'globaltimes.cn', 'cgtn.com',
  // partisan / advocacy / opinion-led
  'breitbart.com', 'infowars.com', 'zerohedge.com', 'thegatewaypundit.com',
  'dailykos.com', 'theblaze.com', 'newsmax.com', 'oann.com',
  'memri.org', 'jihadwatch.org', 'electronicintifada.net',
  // unverified trackers / aggregators / social
  'twitter.com', 'x.com', 'telegram.org', 't.me', 'reddit.com', 'medium.com',
  'substack.com', 'liveuamap.com', 'southfront.org', 'thecradle.co',
];

export function isBlockedHost(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    return BLOCKED_HOSTS.some((b) => h === b || h.endsWith('.' + b));
  } catch { return true; }
}
