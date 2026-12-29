// src/utils/pincodeService.js

const stateCityPincodeCache = new Map();

const stripDiacritics = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const STATE_CITY_PINCODES = {
  'bihar|aurangabad': '824101',
  'maharashtra|aurangabad': '431001',
  'himachal pradesh|bilaspur': '174001',
  'chhattisgarh|bilaspur': '495001',
  'tripura|udaipur': '799120',
  'rajasthan|udaipur': '313001',
};

const MAJOR_CITY_PINCODES = {
  bhopal: '462001',
  indore: '452001',
  gwalior: '474001',
  jabalpur: '482001',
  ujjain: '456001',
  sagar: '470001',
  hoshangabad: '461001',
  narmadapuram: '461001',
  rewa: '486001',
  satna: '485001',
  dewas: '455001',
  ratlam: '457001',
  katni: '483501',
  singrauli: '486889',
  mumbai: '400001',
  'navi mumbai': '400703',
  pune: '411001',
  nagpur: '440001',
  nashik: '422001',
  thane: '400601',
  aurangabad: '431001',
  solapur: '413001',
  kolhapur: '416001',
  amravati: '444601',
  'new delhi': '110001',
  delhi: '110001',
  dwarka: '110075',
  rohini: '110085',
  saket: '110017',
  bengaluru: '560001',
  bangalore: '560001',
  mysuru: '570001',
  mangaluru: '575001',
  hubballi: '580020',
  belagavi: '590001',
  ahmedabad: '380001',
  surat: '395001',
  vadodara: '390001',
  rajkot: '360001',
  gandhinagar: '382010',
  bhavnagar: '364001',
  jamnagar: '361001',
  jaipur: '302001',
  udaipur: '313001',
  jodhpur: '342001',
  kota: '324001',
  ajmer: '305001',
  bikaner: '334001',
  lucknow: '226001',
  noida: '201301',
  kanpur: '208001',
  varanasi: '221001',
  agra: '282001',
  ghaziabad: '201001',
  prayagraj: '211001',
  meerut: '250001',
  gorakhpur: '273001',
  chennai: '600001',
  coimbatore: '641001',
  madurai: '625001',
  tiruchirappalli: '620001',
  salem: '636001',
  hyderabad: '500001',
  warangal: '506001',
  nizamabad: '503001',
  karimnagar: '505001',
  visakhapatnam: '530001',
  vijayawada: '520001',
  guntur: '522001',
  tirupati: '517501',
  kolkata: '700001',
  howrah: '711101',
  siliguri: '734001',
  durgapur: '713201',
  asansol: '713301',
  // Bihar
  patna: '800001',
  nalanda: '803111',
  'bihar sharif': '803101',
  rajgir: '803116',
  gaya: '823001',
  bhagalpur: '812001',
  muzaffarpur: '842001',
  darbhanga: '846004',
  purnia: '854301',
  arrah: '802301',
  arwal: '804401',
  araria: '854311',
  bagaha: '845101',
  banka: '813102',
  begusarai: '851101',
  bettiah: '845438',
  bhabua: '821101',
  buxar: '802101',
  chhapra: '841301',
  danapur: '801503',
  dehri: '821307',
  gopalganj: '841428',
  hajipur: '844101',
  jamalpur: '811214',
  jamui: '811307',
  jehanabad: '804408',
  katihar: '854105',
  khagaria: '851204',
  kishanganj: '855107',
  lakhisarai: '811311',
  madhepura: '852113',
  madhubani: '847211',
  motihari: '845401',
  munger: '811201',
  nawada: '805110',
  saharsa: '852201',
  samastipur: '848101',
  sasaram: '821115',
  sheikhpura: '811105',
  sheohar: '843329',
  sitamarhi: '843302',
  siwan: '841226',
  supaul: '852131',
  vaishali: '844128',
  // Other states & UTs
  chandigarh: '160001',
  bhubaneswar: '751001',
  cuttack: '753001',
  rourkela: '769001',
  puri: '752001',
  kochi: '682001',
  thiruvananthapuram: '695001',
  kozhikode: '673001',
  thrissur: '680001',
  raipur: '492001',
  bhilai: '490001',
  bilaspur: '495001',
  ranchi: '834001',
  jamshedpur: '831001',
  dhanbad: '826001',
  bokaro: '827001',
  deoghar: '814112',
  guwahati: '781001',
  silchar: '788001',
  dibrugarh: '786001',
  dehradun: '248001',
  haridwar: '249401',
  rishikesh: '249201',
  nainital: '263001',
  ludhiana: '141001',
  amritsar: '143001',
  jalandhar: '144001',
  patiala: '147001',
  mohali: '160055',
  gurugram: '122001',
  faridabad: '121001',
  panipat: '132103',
  ambala: '134003',
  shimla: '171001',
  manali: '175131',
  dharamshala: '176215',
  srinagar: '190001',
  jammu: '180001',
  panaji: '403001',
  margao: '403601',
  imphal: '795001',
  shillong: '793001',
  aizawl: '796001',
  kohima: '797001',
  agartala: '799001',
  gangtok: '737101',
  itanagar: '791111',
  puducherry: '605001',
  leh: '194101',
  'port blair': '744101',
};

const fetchWithTimeout = async (url, timeoutMs = 4500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Fetches primary 6-digit Indian pincode for a selected State & City.
 * Tries fast Nominatim structured lookup, free-text fallback, India Post PostOffice API, and major-city map.
 *
 * @param {string} state
 * @param {string} city
 * @returns {Promise<{ pincode: string, pincodes: string[], source: string } | null>}
 */
export const fetchPincodeByStateAndCity = async (state, city) => {
  const cleanState = stripDiacritics(state);
  const cleanCity = stripDiacritics(city);
  if (!cleanState || !cleanCity) return null;

  const cacheKey = `${cleanState.toLowerCase()}|${cleanCity.toLowerCase()}`;
  if (stateCityPincodeCache.has(cacheKey)) {
    return stateCityPincodeCache.get(cacheKey);
  }

  const saveResult = (res) => {
    if (res?.pincode) stateCityPincodeCache.set(cacheKey, res);
    return res;
  };

  // 1. Primary: Nominatim OpenStreetMap structured city+state lookup (typically ~200ms)
  const nominatimUrls = [
    `https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(cleanCity)}&state=${encodeURIComponent(cleanState)}&country=India&format=json&addressdetails=1&limit=5`,
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${cleanCity}, ${cleanState}, India`)}&format=json&addressdetails=1&limit=5`,
  ];

  for (const url of nominatimUrls) {
    try {
      const response = await fetchWithTimeout(url, 4000);
      if (response.ok) {
        const items = await response.json();
        if (Array.isArray(items) && items.length > 0) {
          const stateLower = cleanState.toLowerCase();
          const pinMatches = items
            .map((it) => ({
              pin: String(it?.address?.postcode || '').replace(/\D/g, ''),
              stateMatch: String(it?.address?.state || '').toLowerCase().includes(stateLower),
            }))
            .filter((x) => x.pin.length === 6);

          const ordered = [
            ...pinMatches.filter((x) => x.stateMatch),
            ...pinMatches.filter((x) => !x.stateMatch),
          ];
          const uniquePins = [...new Set(ordered.map((x) => x.pin))];
          if (uniquePins.length > 0) {
            return saveResult({
              pincode: uniquePins[0],
              pincodes: uniquePins,
              source: 'Nominatim',
            });
          }
        }
      }
    } catch {
      // Fall through to next lookup tier
    }
  }

  // 2. Secondary: Official India Post PostOffice lookup by city name
  try {
    const response = await fetchWithTimeout(
      `https://api.postalpincode.in/postoffice/${encodeURIComponent(cleanCity)}`,
      5500
    );
    if (response.ok) {
      const data = await response.json();
      const postOffices = Array.isArray(data) && data[0]?.Status === 'Success' ? data[0].PostOffice : null;
      if (Array.isArray(postOffices) && postOffices.length > 0) {
        const stateLower = cleanState.toLowerCase();
        const sameState = postOffices.filter(
          (po) => String(po?.State || '').toLowerCase() === stateLower
        );
        const candidates = sameState.length > 0 ? sameState : postOffices;
        const sorted = [...candidates].sort((a, b) => {
          const aHead = String(a?.BranchType || '').toLowerCase().includes('head') ? 0 : 1;
          const bHead = String(b?.BranchType || '').toLowerCase().includes('head') ? 0 : 1;
          return aHead - bHead;
        });
        const uniquePins = [
          ...new Set(
            sorted
              .map((po) => String(po?.Pincode || '').replace(/\D/g, ''))
              .filter((pin) => pin.length === 6)
          ),
        ];
        if (uniquePins.length > 0) {
          return saveResult({
            pincode: uniquePins[0],
            pincodes: uniquePins,
            source: 'IndiaPost',
          });
        }
      }
    }
  } catch {
    // Fallback below
  }

  // 3. Offline / timeout fallback for Indian cities (state-specific first, then city-level)
  const fallbackPin =
    STATE_CITY_PINCODES[cacheKey] ||
    MAJOR_CITY_PINCODES[cleanCity.toLowerCase()];
  if (fallbackPin) {
    return saveResult({
      pincode: fallbackPin,
      pincodes: [fallbackPin],
      source: 'Fallback',
    });
  }

  return null;
};

/**
 * Validates and fetches city, state, and area list for Indian Pincodes
 * via official India Post API with fallback to Zippopotam.
 *
 * @param {string} pincode - 6 digit Indian pincode
 * @returns {Promise<{ city: string, state: string, area: string, areas: string[], country: string } | null>}
 */
export const fetchPincodeDetails = async (pincode) => {
  const clean = String(pincode || '').replace(/\D/g, '');
  if (clean.length !== 6) return null;

  // 1. Primary: Official India Post API (api.postalpincode.in)
  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${clean}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (response.ok) {
      const data = await response.json();
      if (
        Array.isArray(data) &&
        data[0]?.Status === 'Success' &&
        Array.isArray(data[0]?.PostOffice) &&
        data[0].PostOffice.length > 0
      ) {
        const postOffices = data[0].PostOffice;
        const firstPo = postOffices[0];
        const uniqueAreas = [
          ...new Set(postOffices.map((po) => po.Name).filter(Boolean)),
        ];

        return {
          city: firstPo.District || firstPo.Division || firstPo.Block || firstPo.Circle,
          state: firstPo.State,
          area: firstPo.Name || '',
          areas: uniqueAreas,
          country: 'India',
          source: 'IndiaPost',
        };
      }
    }
  } catch (err) {
    console.warn('India Post API lookup failed, trying fallback service:', err);
  }

  // 2. Secondary Fallback: Zippopotam India (api.zippopotam.us)
  try {
    const response = await fetch(`https://api.zippopotam.us/in/${clean}`);
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data?.places) && data.places.length > 0) {
        const place = data.places[0];
        const uniqueAreas = [
          ...new Set(data.places.map((p) => p['place name']).filter(Boolean)),
        ];

        return {
          city: place['place name'] || place['state'],
          state: place['state'],
          area: place['place name'] || '',
          areas: uniqueAreas,
          country: 'India',
          source: 'Zippopotam',
        };
      }
    }
  } catch (err) {
    console.warn('Zippopotam API lookup failed:', err);
  }

  return null;
};

