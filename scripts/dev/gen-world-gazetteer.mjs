import fs from 'node:fs';
import { GAZETTEER } from '/home/user/gulf-brief/scripts/lib/gazetteer.mjs';

const g = JSON.parse(fs.readFileSync('/home/user/gulf-brief/site/vendor/countries-110m.geo.json','utf8'));
const ringArea = (r) => { let a=0; for(let i=0,j=r.length-1;i<r.length;j=i++) a += (r[j][0]*r[i][1]-r[i][0]*r[j][1]); return Math.abs(a/2); };
const ringCentroid = (r) => { let x=0,y=0,a=0; for(let i=0,j=r.length-1;i<r.length;j=i++){const f=r[j][0]*r[i][1]-r[i][0]*r[j][1]; a+=f; x+=(r[j][0]+r[i][0])*f; y+=(r[j][1]+r[i][1])*f;} a*=0.5; return a===0?r[0]:[x/(6*a), y/(6*a)]; };

// Largest landmass, not the all-polygon centroid: France's would otherwise sit
// in the Atlantic, pulled there by its overseas territories.
function rep(feat) {
  const gm = feat.geometry; if(!gm) return null;
  const polys = gm.type==='Polygon' ? [gm.coordinates] : gm.type==='MultiPolygon' ? gm.coordinates : [];
  let best=null, bestA=-1;
  for (const p of polys) { const a=ringArea(p[0]); if(a>bestA){bestA=a; best=p[0];} }
  if(!best) return null;
  const c = ringCentroid(best);
  return [Number(c[1].toFixed(3)), Number(c[0].toFixed(3))];
}

// Names in the 110m set are cartographic shorthand; these are what news text says.
const ALIAS = {
  'united states of america': ['united states','usa','u s','america','american','americans','washington'],
  'united kingdom': ['britain','british','uk','london'],
  'russia': [], 'china': ['chinese','beijing'], 'india': ['indian','new delhi','delhi'],
  'iran': ['iranian','iranians'], 'israel': ['israeli','israelis'], 'turkey': ['turkish','ankara','istanbul','turkiye'],
  'egypt': ['egyptian','cairo'], 'france': ['french','paris'], 'germany': ['german','berlin'],
  'italy': ['italian','rome'], 'spain': ['spanish','madrid'], 'japan': ['japanese','tokyo'],
  'south korea': ['korean','seoul'], 'north korea': ['pyongyang'], 'pakistan': ['pakistani','islamabad'],
  'afghanistan': ['afghan','kabul'], 'brazil': ['brazilian','brasilia'], 'mexico': ['mexican','mexico city'],
  'nigeria': ['nigerian','abuja','lagos'], 'ethiopia': ['ethiopian','addis ababa'], 'kenya': ['kenyan','nairobi'],
  'south africa': ['johannesburg','pretoria','cape town'], 'indonesia': ['indonesian','jakarta'],
  'thailand': ['thai','bangkok'], 'vietnam': ['vietnamese','hanoi'], 'philippines': ['filipino','manila'],
  'australia': ['australian','canberra','sydney'], 'canada': ['canadian','ottawa'],
  'argentina': ['argentine','buenos aires'], 'colombia': ['colombian','bogota'], 'venezuela': ['caracas'],
  'ecuador': ['ecuadorean','ecuadorian','quito'], 'peru': ['peruvian','lima'], 'chile': ['santiago'],
  'poland': ['polish','warsaw'], 'netherlands': ['dutch','amsterdam','the hague'], 'belgium': ['brussels'],
  'sweden': ['swedish','stockholm'], 'norway': ['norwegian','oslo'], 'denmark': ['danish','copenhagen'],
  'finland': ['finnish','helsinki'], 'greece': ['greek','athens'], 'portugal': ['lisbon'],
  'switzerland': ['swiss','geneva','bern','davos'], 'austria': ['vienna'], 'ireland': ['irish','dublin'],
  'libya': ['libyan','tripoli','benghazi'], 'tunisia': ['tunisian','tunis'], 'algeria': ['algerian','algiers'],
  'morocco': ['moroccan','rabat','casablanca'], 'bangladesh': ['dhaka'], 'sri lanka': ['colombo'],
  'myanmar': ['burma','yangon'], 'malaysia': ['kuala lumpur'], 'singapore': [], 'taiwan': ['taipei'],
  'kazakhstan': ['astana','almaty'], 'azerbaijan': ['baku'], 'armenia': ['yerevan'], 'georgia': ['tbilisi'],
  'belarus': ['minsk'], 'romania': ['bucharest'], 'hungary': ['budapest'], 'czechia': ['czech republic','prague'],
  'somalia': ['somali','mogadishu'], 'eritrea': ['asmara'], 'chad': ['ndjamena'], 'niger': ['niamey'],
  'mali': ['bamako'], 'burkina faso': ['ouagadougou'], 'ghana': ['accra'], 'senegal': ['dakar'],
  'dem. rep. congo': ['democratic republic of congo','drc','kinshasa'], 'uganda': ['kampala'],
  'tanzania': ['dar es salaam','dodoma'], 'zimbabwe': ['harare'], 'zambia': ['lusaka'],
  'mozambique': ['maputo'], 'angola': ['luanda'], 'cameroon': ['yaounde'], 'benin': ['cotonou'],
  'ivory coast': ["cote d'ivoire",'abidjan'], 'cuba': ['havana'], 'haiti': ['port-au-prince'],
  'new zealand': ['wellington'], 'nepal': ['kathmandu'], 'cambodia': ['phnom penh'], 'laos': ['vientiane'],
  'mongolia': ['ulaanbaatar'], 'uzbekistan': ['tashkent'], 'turkmenistan': ['ashgabat'],
  'kyrgyzstan': ['bishkek'], 'tajikistan': ['dushanbe'], 'bulgaria': ['sofia'], 'serbia': ['belgrade'],
  'croatia': ['zagreb'], 'slovakia': ['bratislava'], 'slovenia': ['ljubljana'], 'bosnia and herz.': ['sarajevo'],
  'albania': ['tirana'], 'moldova': ['chisinau'], 'lithuania': ['vilnius'], 'latvia': ['riga'],
  'estonia': ['tallinn'], 'iceland': ['reykjavik'], 'cyprus': ['nicosia'], 'malta': ['valletta'],
};

// A capital's name must not be pinned to its country's centre: "Accra" would
// then sit three hundred kilometres from Accra. Country names and demonyms
// legitimately mean the whole country, so only those are generated here.
// Real city coordinates live in the hand-written blocks above.
const CAPITALS = new Set(Object.values(ALIAS).flat().filter((a) => /^(washington|london|beijing|new delhi|delhi|ankara|istanbul|cairo|paris|berlin|rome|madrid|tokyo|seoul|pyongyang|islamabad|kabul|brasilia|mexico city|abuja|lagos|addis ababa|nairobi|johannesburg|pretoria|cape town|jakarta|bangkok|hanoi|manila|canberra|sydney|ottawa|buenos aires|bogota|caracas|quito|lima|santiago|warsaw|amsterdam|the hague|brussels|stockholm|oslo|copenhagen|helsinki|athens|lisbon|geneva|bern|davos|vienna|dublin|tripoli|benghazi|tunis|algiers|rabat|casablanca|dhaka|colombo|yangon|kuala lumpur|taipei|astana|almaty|baku|yerevan|tbilisi|minsk|bucharest|budapest|prague|mogadishu|asmara|ndjamena|niamey|bamako|ouagadougou|accra|dakar|kinshasa|kampala|dar es salaam|dodoma|harare|lusaka|maputo|luanda|yaounde|cotonou|abidjan|havana|port-au-prince|wellington|kathmandu|phnom penh|vientiane|ulaanbaatar|tashkent|ashgabat|bishkek|dushanbe|sofia|belgrade|zagreb|bratislava|ljubljana|sarajevo|tirana|chisinau|vilnius|riga|tallinn|reykjavik|nicosia|valletta)$/.test(a)));

const out = new Map();
for (const f of g.features) {
  const raw = (f.properties.name || '').toLowerCase().trim();
  if (!raw) continue;
  const c = rep(f);
  if (!c) continue;
  for (const k of [raw, ...(ALIAS[raw] || [])]) {
    if (!k || k.length < 3) continue;
    if (CAPITALS.has(k)) continue;
    if (Object.prototype.hasOwnProperty.call(GAZETTEER, k)) continue;  // never override a hand-placed entry
    if (out.has(k)) continue;
    out.set(k, c);
  }
}
const keys=[...out.keys()].sort();
let s = '\n  // ---- World coverage, generated from the vendored Natural Earth 110m set:\n'
      + '  // the representative point of each country\'s largest landmass, plus the\n'
      + '  // demonyms and capitals news text actually uses. Hand-placed entries above\n'
      + '  // are never overridden. Regenerate with scripts/dev/gen-world-gazetteer.mjs.\n';
let line='  ';
for (const k of keys) {
  const piece = `'${k.replace(/'/g,"\\'")}': [${out.get(k)[0]}, ${out.get(k)[1]}], `;
  if ((line+piece).length > 96) { s += line.trimEnd()+'\n'; line='  '; }
  line += piece;
}
s += line.trimEnd().replace(/,$/,',')+'\n';
fs.writeFileSync('/tmp/claude-0/s/067760447178/scratchpad/world-block.txt', s);
console.log('generated', keys.length, 'entries');
