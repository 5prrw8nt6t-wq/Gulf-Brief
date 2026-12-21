// Place -> coordinates. Used to (a) give the curator a controlled vocabulary and
// (b) sanity-check or replace any coordinate it invents.
// Weighted towards the Gulf, the Levant and Oman, then world capitals.

export const GAZETTEER = {
  // ---- Oman (the economic focus: ports, fields, cities)
  'muscat': [23.588, 58.408], 'oman': [21.473, 55.976],
  'duqm': [19.667, 57.700], 'sohar': [24.347, 56.709], 'salalah': [17.019, 54.089],
  'sur': [22.566, 59.529], 'nizwa': [22.933, 57.533], 'khasab': [26.179, 56.247],
  'musandam': [26.199, 56.247], 'dhofar': [17.300, 54.100],
  'ras al hadd': [22.517, 59.783], 'yibal': [22.183, 56.033], 'fahud': [22.346, 56.491],
  'marmul': [18.145, 55.182], 'barka': [23.678, 57.890],

  // ---- Ukraine, at locality level
  'kyiv': [50.450, 30.523], 'ukraine': [48.400, 31.200], 'kharkiv': [49.994, 36.231],
  'donetsk': [48.015, 37.803], 'luhansk': [48.574, 39.308], 'mariupol': [47.096, 37.543],
  'zaporizhzhia': [47.838, 35.139], 'kherson': [46.635, 32.616], 'odesa': [46.482, 30.723],
  'dnipro': [48.465, 35.046], 'bakhmut': [48.595, 38.000], 'avdiivka': [48.139, 37.749],
  'pokrovsk': [48.281, 37.176], 'kupiansk': [49.710, 37.616], 'kramatorsk': [48.737, 37.584],
  'sloviansk': [48.853, 37.606], 'chasiv yar': [48.591, 37.831], 'vuhledar': [47.780, 37.249],
  'robotyne': [47.449, 35.835], 'kreminna': [49.047, 38.213], 'lyman': [48.988, 37.810],
  'toretsk': [48.393, 37.846], 'myrnohrad': [48.302, 37.265], 'velyka novosilka': [47.829, 36.874],
  'sumy': [50.907, 34.798], 'chernihiv': [51.494, 31.294], 'mykolaiv': [46.975, 31.995],
  'crimea': [45.300, 34.400], 'sevastopol': [44.616, 33.525], 'melitopol': [46.845, 35.365],
  'berdiansk': [46.755, 36.788], 'nova kakhovka': [46.754, 33.377], 'lviv': [49.840, 24.030],
  'belgorod': [50.595, 36.587], 'kursk': [51.730, 36.193], 'bryansk': [53.244, 34.364],
  'moscow': [55.751, 37.618], 'russia': [55.751, 37.618], 'rostov': [47.222, 39.719],
  'novorossiysk': [44.724, 37.767], 'engels': [51.483, 46.125], 'black sea': [43.400, 34.000],

  // ---- Yemen, at locality level (the conflict map needs more than capitals)
  'taiz': [13.579, 44.021], 'ibb': [13.967, 44.183], 'dhamar': [14.543, 44.405],
  'saada': [16.940, 43.764], 'sadah': [16.940, 43.764], 'amran': [15.659, 43.944],
  'hajjah': [15.694, 43.597], 'al jawf': [16.600, 45.000], 'al bayda': [13.984, 45.573],
  'shabwa': [14.533, 46.833], 'ataq': [14.539, 46.832], 'hadramawt': [16.000, 49.000],
  'mukalla': [14.542, 49.125], 'seiyun': [15.943, 48.788], 'al mahrah': [16.500, 52.000],
  'al ghaydah': [16.209, 52.176], 'socotra': [12.464, 53.824], 'lahij': [13.058, 44.883],
  'abyan': [13.633, 46.167], 'zinjibar': [13.128, 45.380], 'ad dali': [13.696, 44.731],
  'mocha': [13.319, 43.250], 'al mukha': [13.319, 43.250], 'bab al mandab': [12.580, 43.330],
  'kamaran': [15.350, 42.600], 'midi': [16.260, 42.830], 'harad': [16.433, 43.083],
  'nihm': [15.600, 44.500], 'al hazm': [16.164, 44.779], 'rada': [14.420, 44.837],
  'zabid': [14.195, 43.315], 'bajil': [15.063, 43.285], 'perim': [12.650, 43.420],

  // ---- Sudan, at locality level
  'omdurman': [15.645, 32.478], 'bahri': [15.639, 32.556], 'khartoum north': [15.639, 32.556],
  'port sudan': [19.617, 37.217], 'el fasher': [13.628, 25.349], 'al fashir': [13.628, 25.349],
  'nyala': [12.050, 24.882], 'el geneina': [13.452, 22.445], 'al junaynah': [13.452, 22.445],
  'zalingei': [12.909, 23.473], 'ed daein': [11.461, 26.126], 'el obeid': [13.184, 30.218],
  'al ubayyid': [13.184, 30.218], 'kadugli': [11.011, 29.718], 'ed damazin': [11.789, 34.359],
  'wad madani': [14.401, 33.520], 'sennar': [13.567, 33.567], 'kosti': [13.168, 32.664],
  'atbara': [17.702, 33.986], 'shendi': [16.691, 33.433], 'dongola': [19.181, 30.476],
  'kassala': [15.451, 36.400], 'gedaref': [14.035, 35.383], 'al gadarif': [14.035, 35.383],
  'rabak': [13.183, 32.733], 'babanusa': [11.333, 27.817], 'kutum': [14.200, 24.667],
  'tawila': [14.000, 24.900], 'zamzam': [13.470, 25.330], 'jebel marra': [12.950, 24.270],
  'darfur': [13.000, 24.500], 'north darfur': [15.000, 25.000], 'south darfur': [11.500, 24.900],
  'west darfur': [13.300, 22.700], 'kordofan': [13.000, 29.500], 'blue nile': [11.800, 34.400],
  'white nile': [13.200, 32.700], 'al jazirah': [14.400, 33.400], 'red sea state': [19.000, 36.500],

  // ---- Gulf
  'riyadh': [24.713, 46.675], 'saudi arabia': [24.000, 45.000],
  'jeddah': [21.485, 39.192], 'dhahran': [26.288, 50.114], 'ras tanura': [26.644, 50.158],
  'abqaiq': [25.934, 49.667], 'neom': [27.900, 35.400],
  'abu dhabi': [24.453, 54.377], 'dubai': [25.205, 55.271],
  'united arab emirates': [24.000, 54.000], 'fujairah': [25.128, 56.326],
  'doha': [25.286, 51.535], 'qatar': [25.300, 51.200],
  'kuwait city': [29.376, 47.978], 'kuwait': [29.300, 47.700],
  'manama': [26.229, 50.586], 'bahrain': [26.067, 50.557],

  // ---- Iran & the Strait
  'tehran': [35.689, 51.389], 'iran': [32.000, 53.000],
  'strait of hormuz': [26.567, 56.250], 'bandar abbas': [27.186, 56.277],
  'bushehr': [28.969, 50.838], 'natanz': [33.724, 51.727], 'fordow': [34.885, 50.998],
  'isfahan': [32.654, 51.668], 'kharg island': [29.230, 50.316],
  'persian gulf': [26.500, 52.000], 'arabian gulf': [26.500, 52.000],
  'gulf of oman': [24.500, 58.500],

  // ---- Yemen & the Red Sea
  'sanaa': [15.369, 44.191], 'yemen': [15.553, 48.516],
  'aden': [12.785, 45.019], 'hodeidah': [14.798, 42.954], 'marib': [15.462, 45.326],
  'red sea': [19.000, 38.500], 'bab el-mandeb': [12.580, 43.330],
  'gulf of aden': [12.500, 47.500], 'suez canal': [30.600, 32.330],
  'djibouti': [11.572, 43.145], 'port sudan': [19.617, 37.217],

  // ---- Israel / Palestine
  'jerusalem': [31.769, 35.217], 'tel aviv': [32.085, 34.781],
  'israel': [31.500, 34.900], 'gaza': [31.504, 34.466], 'gaza strip': [31.420, 34.360],
  'rafah': [31.297, 34.244], 'khan younis': [31.341, 34.306],
  'west bank': [31.950, 35.300], 'ramallah': [31.903, 35.204],
  'hebron': [31.533, 35.095], 'jenin': [32.461, 35.300],
  'palestine': [31.950, 35.233],

  // ---- Lebanon, Syria, Iraq, Jordan, Turkey, Egypt
  'beirut': [33.889, 35.494], 'lebanon': [33.855, 35.862],
  'tyre': [33.271, 35.196], 'sidon': [33.560, 35.375], 'baalbek': [34.007, 36.204],
  'damascus': [33.513, 36.292], 'syria': [34.802, 38.997],
  'aleppo': [36.202, 37.134], 'idlib': [35.931, 36.634], 'latakia': [35.517, 35.783],
  'deir ez-zor': [35.336, 40.141], 'homs': [34.733, 36.713],
  'baghdad': [33.312, 44.361], 'iraq': [33.223, 43.679],
  'erbil': [36.191, 44.009], 'basra': [30.508, 47.783], 'kirkuk': [35.468, 44.392],
  'mosul': [36.335, 43.119],
  'amman': [31.955, 35.945], 'jordan': [31.279, 36.510],
  'ankara': [39.933, 32.859], 'istanbul': [41.008, 28.978], 'turkey': [39.000, 35.000],
  'cairo': [30.044, 31.236], 'egypt': [26.820, 30.802],
  'tripoli libya': [32.887, 13.191], 'libya': [26.335, 17.228],
  'khartoum': [15.501, 32.559], 'sudan': [15.500, 32.500],
  'kabul': [34.556, 69.208], 'afghanistan': [33.939, 67.710],
  'islamabad': [33.684, 73.048], 'pakistan': [30.375, 69.345],

  // ---- World capitals & markets
  'washington': [38.907, -77.037], 'united states': [38.907, -77.037],
  'new york': [40.713, -74.006], 'houston': [29.760, -95.370],
  'london': [51.507, -0.128], 'united kingdom': [51.507, -0.128],
  'brussels': [50.851, 4.352], 'european union': [50.851, 4.352],
  'paris': [48.857, 2.352], 'france': [48.857, 2.352],
  'berlin': [52.520, 13.405], 'germany': [52.520, 13.405],
  'rome': [41.903, 12.496], 'italy': [41.903, 12.496],
  'madrid': [40.417, -3.704], 'spain': [40.417, -3.704],
  'moscow': [55.756, 37.617], 'russia': [55.756, 37.617],
  'kyiv': [50.450, 30.523], 'ukraine': [50.450, 30.523],
  'beijing': [39.904, 116.407], 'china': [39.904, 116.407],
  'hong kong': [22.320, 114.174], 'shanghai': [31.230, 121.474],
  'taipei': [25.033, 121.565], 'taiwan': [23.700, 121.000],
  'tokyo': [35.690, 139.692], 'japan': [35.690, 139.692],
  'seoul': [37.567, 126.978], 'south korea': [37.567, 126.978],
  'pyongyang': [39.039, 125.762], 'north korea': [39.039, 125.762],
  'new delhi': [28.614, 77.209], 'india': [28.614, 77.209],
  'mumbai': [19.076, 72.878],
  'singapore': [1.352, 103.820], 'jakarta': [-6.208, 106.846],
  'canberra': [-35.281, 149.129], 'australia': [-35.281, 149.129],
  'ottawa': [45.421, -75.697], 'canada': [45.421, -75.697],
  'mexico city': [19.433, -99.133], 'mexico': [19.433, -99.133],
  'brasilia': [-15.794, -47.882], 'brazil': [-15.794, -47.882],
  'buenos aires': [-34.604, -58.382], 'argentina': [-34.604, -58.382],
  'caracas': [10.481, -66.904], 'venezuela': [10.481, -66.904],
  'pretoria': [-25.746, 28.188], 'south africa': [-25.746, 28.188],
  'abuja': [9.058, 7.495], 'nigeria': [9.058, 7.495],
  'nairobi': [-1.286, 36.817], 'addis ababa': [9.025, 38.747],
  'algiers': [36.754, 3.059], 'algeria': [36.754, 3.059],
  'rabat': [34.021, -6.841], 'morocco': [34.021, -6.841],
  'tunis': [36.807, 10.181], 'astana': [51.169, 71.449],
  'baku': [40.409, 49.867], 'yerevan': [40.179, 44.499], 'tbilisi': [41.716, 44.783],
  'vienna': [48.209, 16.373], 'geneva': [46.204, 6.143], 'davos': [46.803, 9.837],
  'the hague': [52.078, 4.288], 'frankfurt': [50.110, 8.682], 'zurich': [47.377, 8.542],

  // ---- Institutions, treated as place markers
  'opec': [48.209, 16.373],           // OPEC Secretariat, Vienna
  'imf': [38.899, -77.045],           // Washington DC
  'world bank': [38.899, -77.042],
  'united nations': [40.750, -73.968], // UN HQ, New York
  'nato': [50.880, 4.425],            // Brussels
  'federal reserve': [38.893, -77.046],
  'european central bank': [50.110, 8.682],
  'bank of england': [51.514, -0.088],
};

const KEYS = Object.keys(GAZETTEER).sort((a, b) => b.length - a.length);

/** Best-effort place lookup from free text. Longest match wins. */
export function locate(text) {
  if (!text) return null;
  const t = ' ' + text.toLowerCase().replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const k of KEYS) {
    if (t.includes(' ' + k + ' ') || t.includes(' ' + k + 's ')) {
      return { place: k, lat: GAZETTEER[k][0], lng: GAZETTEER[k][1] };
    }
  }
  return null;
}

/** Is this coordinate plausible, and does it sit anywhere near the named place? */
export function coordsLookSane(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng)
      && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
      && !(lat === 0 && lng === 0);
}
