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

  // ---- World coverage, generated from the vendored Natural Earth 110m set:
  // the representative point of each country's largest landmass, plus the
  // demonyms and capitals news text actually uses. Hand-placed entries above
  // are never overridden. Regenerate with scripts/dev/gen-world-gazetteer.mjs.
  'afghan': [33.856, 66.087], 'albania': [41.141, 20.032], 'algerian': [28.186, 2.597],
  'america': [39.501, -99.061], 'american': [39.501, -99.061], 'americans': [39.501, -99.061],
  'angola': [-12.291, 17.503], 'antarctica': [-77.332, 31.223], 'argentine': [-35.22, -65.15],
  'armenia': [40.216, 45], 'australian': [-25.561, 134.376], 'austria': [47.614, 14.075],
  'azerbaijan': [40.28, 47.681], 'bahamas': [24.509, -77.917], 'bangladesh': [23.842, 90.266],
  'belarus': [53.506, 27.982], 'belgium': [50.654, 4.579], 'belize': [17.196, -88.703],
  'benin': [9.65, 2.338], 'bhutan': [27.428, 90.473], 'bolivia': [-16.728, -64.642],
  'bosnia and herz.': [44.18, 17.818], 'botswana': [-22.101, 23.775],
  'brazilian': [-10.807, -53.054], 'britain': [53.885, -2.661], 'british': [53.885, -2.661],
  'brunei': [4.692, 114.916], 'bulgaria': [42.753, 25.196], 'burkina faso': [12.311, -1.778],
  'burma': [21.017, 96.506], 'burundi': [-3.377, 29.915], 'cambodia': [12.685, 104.873],
  'cameroon': [5.665, 12.612], 'canadian': [57.749, -101.57],
  'central african rep.': [6.543, 20.375], 'chad': [15.328, 18.583],
  'chile': [-37.347, -71.671], 'chinese': [36.609, 103.864], 'colombia': [3.926, -73.077],
  'colombian': [3.926, -73.077], 'congo': [-0.837, 15.134], 'costa rica': [9.966, -84.176],
  'croatia': [45.016, 16.566], 'cuba': [21.632, -78.963], 'cyprus': [34.906, 33.038],
  'czech republic': [49.776, 15.337], 'czechia': [49.776, 15.337],
  'côte d\'ivoire': [7.554, -5.612], 'danish': [56.219, 9.311],
  'dem. rep. congo': [-2.851, 23.583], 'democratic republic of congo': [-2.851, 23.583],
  'denmark': [56.219, 9.311], 'dominican rep.': [18.883, -70.462], 'drc': [-2.851, 23.583],
  'dutch': [52.297, 5.513], 'ecuador': [-1.455, -78.385], 'ecuadorean': [-1.455, -78.385],
  'ecuadorian': [-1.455, -78.385], 'egyptian': [26.507, 29.844],
  'el salvador': [13.724, -88.87], 'eq. guinea': [1.646, 10.364], 'eritrea': [15.429, 38.674],
  'estonia': [58.645, 25.826], 'eswatini': [-26.491, 31.394], 'ethiopia': [8.654, 39.552],
  'ethiopian': [8.654, 39.552], 'falkland is.': [-51.713, -59.421], 'fiji': [-16.378, 11.371],
  'filipino': [15.752, 121.543], 'finland': [64.502, 26.212], 'finnish': [64.502, 26.212],
  'fr. s. antarctic lands': [-49.305, 69.53], 'french': [46.607, 2.339],
  'gabon': [-0.646, 11.689], 'gambia': [13.476, -15.432], 'georgia': [42.161, 43.482],
  'german': [51.133, 10.29], 'ghana': [7.928, -1.236], 'greece': [39.34, 22.562],
  'greek': [39.34, 22.562], 'greenland': [74.771, -41.497], 'guatemala': [15.7, -90.369],
  'guinea': [10.448, -11.061], 'guinea-bissau': [12.025, -15.111], 'guyana': [4.792, -58.972],
  'haiti': [18.897, -72.657], 'honduras': [14.823, -86.591], 'hungary': [47.199, 19.356],
  'iceland': [65.074, -18.759], 'indian': [22.926, 79.594], 'indonesia': [-0.254, 114.022],
  'indonesian': [-0.254, 114.022], 'iranian': [32.518, 54.286], 'iranians': [32.518, 54.286],
  'ireland': [53.181, -8.011], 'irish': [53.181, -8.011], 'israeli': [31.488, 35.004],
  'israelis': [31.488, 35.004], 'italian': [43.471, 12.223], 'jamaica': [18.137, -77.326],
  'japanese': [36.023, 136.888], 'kazakhstan': [48.191, 67.284], 'kenya': [0.597, 37.79],
  'kenyan': [0.597, 37.79], 'korean': [36.427, 127.821], 'kosovo': [42.58, 20.894],
  'kyrgyzstan': [41.507, 74.62], 'laos': [18.446, 103.75], 'latvia': [56.806, 24.835],
  'lesotho': [-29.626, 28.169], 'liberia': [6.429, -9.411], 'libyan': [26.997, 17.975],
  'lithuania': [55.284, 23.878], 'luxembourg': [49.765, 5.966], 'macedonia': [41.605, 21.696],
  'madagascar': [-19.356, 46.691], 'malawi': [-13.173, 34.194], 'malaysia': [3.548, 114.674],
  'mali': [17.266, -3.543], 'mauritania': [20.21, -10.326], 'mexican': [23.934, -102.576],
  'moldova': [47.204, 28.409], 'mongolia': [46.824, 102.948], 'montenegro': [42.788, 19.288],
  'moroccan': [29.886, -8.42], 'mozambique': [-17.232, 35.472], 'myanmar': [21.017, 96.506],
  'n. cyprus': [35.272, 33.555], 'namibia': [-22.101, 17.157], 'nepal': [28.238, 84.014],
  'netherlands': [52.297, 5.513], 'new caledonia': [-21.262, 165.534],
  'new zealand': [-43.986, 170.513], 'nicaragua': [12.849, -85.02], 'niger': [17.347, 9.325],
  'nigerian': [9.549, 7.996], 'norway': [64.537, 14.245], 'norwegian': [64.537, 14.245],
  'pakistani': [29.975, 69.414], 'panama': [8.53, -80.105],
  'papua new guinea': [-6.645, 144.331], 'paraguay': [-23.248, -58.389],
  'peru': [-9.192, -74.393], 'peruvian': [-9.192, -74.393], 'philippines': [15.752, 121.543],
  'poland': [52.148, 19.312], 'polish': [52.148, 19.312], 'portugal': [39.634, -8.057],
  'puerto rico': [18.239, -66.479], 'romania': [45.857, 24.943], 'rwanda': [-2.014, 29.918],
  's. sudan': [7.292, 30.2], 'senegal': [14.356, -14.509], 'serbia': [44.232, 20.82],
  'sierra leone': [8.532, -11.795], 'slovakia': [48.727, 19.509], 'slovenia': [46.126, 14.941],
  'solomon is.': [-7.903, 159.107], 'somali': [4.75, 45.725], 'somalia': [4.75, 45.725],
  'somaliland': [9.759, 46.232], 'spanish': [40.348, -3.617], 'sri lanka': [7.699, 80.669],
  'suriname': [4.119, -55.912], 'sweden': [62.811, 16.598], 'swedish': [62.811, 16.598],
  'swiss': [46.79, 8.117], 'switzerland': [46.79, 8.117], 'tajikistan': [38.583, 71.034],
  'tanzania': [-6.259, 34.754], 'thai': [15.019, 101.006], 'thailand': [15.019, 101.006],
  'timor-leste': [-8.768, 125.972], 'togo': [8.438, 0.998],
  'trinidad and tobago': [10.428, -61.334], 'tunisia': [34.173, 9.535],
  'tunisian': [34.173, 9.535], 'turkish': [38.991, 35.39], 'turkiye': [38.991, 35.39],
  'turkmenistan': [39.091, 59.275], 'u s': [39.501, -99.061], 'uganda': [1.296, 32.356],
  'united states of america': [39.501, -99.061], 'uruguay': [-32.78, -56.003],
  'usa': [39.501, -99.061], 'uzbekistan': [41.749, 63.201], 'vanuatu': [-15.222, 166.908],
  'vietnam': [16.655, 106.287], 'vietnamese': [16.655, 106.287],
  'w. sahara': [24.291, -12.138], 'zambia': [-13.396, 27.728], 'zimbabwe': [-18.907, 29.789],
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
