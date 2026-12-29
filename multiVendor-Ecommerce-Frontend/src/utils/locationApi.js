// src/utils/locationApi.js
// Third-party Country / State / City fetcher using CountriesNow REST API
// Uses native fetch (without auth/custom headers) to avoid third-party CORS preflight issues.

const BASE_URL = 'https://countriesnow.space/api/v0.1';

const countriesCache = { data: null };
const statesCache = new Map();
const citiesCache = new Map();

const FALLBACK_COUNTRIES = [
  'India',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Canada',
  'Australia',
  'Singapore',
];

const FALLBACK_INDIA_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const FALLBACK_CITIES_BY_STATE = {
  'andaman and nicobar islands': ['Port Blair', 'Car Nicobar', 'Diglipur', 'Mayabunder', 'Rangat'],
  'andhra pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Tirupati', 'Rajahmundry', 'Kakinada', 'Kadapa', 'Anantapur', 'Eluru', 'Ongole', 'Vizianagaram'],
  'arunachal pradesh': ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang', 'Ziro', 'Bomdila', 'Tezu'],
  'assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Nagaon', 'Tinsukia', 'Tezpur', 'Bongaigaon', 'Karimganj', 'Sivasagar'],
  'bihar': [
    'Araria', 'Arrah', 'Arwal', 'Aurangabad', 'Bagaha', 'Banka', 'Begusarai', 'Bettiah',
    'Bhabua', 'Bhagalpur', 'Bihar Sharif', 'Buxar', 'Chhapra', 'Danapur', 'Darbhanga',
    'Dehri', 'Gaya', 'Gopalganj', 'Hajipur', 'Jamalpur', 'Jamui', 'Jehanabad', 'Katihar',
    'Khagaria', 'Kishanganj', 'Lakhisarai', 'Madhepura', 'Madhubani', 'Motihari', 'Munger',
    'Muzaffarpur', 'Nalanda', 'Nawada', 'Patna', 'Purnia', 'Rajgir', 'Saharsa', 'Samastipur',
    'Sasaram', 'Sheikhpura', 'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali',
  ],
  'chandigarh': ['Chandigarh'],
  'chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg', 'Rajnandgaon', 'Jagdalpur', 'Raigarh', 'Ambikapur', 'Dhamtari'],
  'dadra and nagar haveli and daman and diu': ['Daman', 'Diu', 'Silvassa'],
  'delhi': ['New Delhi', 'Delhi', 'Dwarka', 'Rohini', 'Saket', 'Karol Bagh', 'Janakpuri', 'Pitampura'],
  'goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda', 'Bicholim'],
  'gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Anand', 'Navsari', 'Morbi', 'Bharuch', 'Vapi'],
  'haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak', 'Sonipat', 'Panchkula', 'Yamunanagar', 'Rewari', 'Bhiwani'],
  'himachal pradesh': ['Shimla', 'Manali', 'Dharamshala', 'Solan', 'Mandi', 'Kullu', 'Hamirpur', 'Una', 'Bilaspur', 'Palampur'],
  'jammu and kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur', 'Kathua', 'Sopore', 'Pulwama'],
  'jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar', 'Hazaribagh', 'Giridih', 'Ramgarh', 'Phusro', 'Dumka'],
  'karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi', 'Kalaburagi', 'Davanagere', 'Ballari', 'Shivamogga', 'Tumakuru', 'Udupi'],
  'kerala': ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam', 'Kannur', 'Alappuzha', 'Palakkad', 'Kottayam', 'Malappuram'],
  'ladakh': ['Leh', 'Kargil'],
  'lakshadweep': ['Kavaratti', 'Agatti', 'Minicoy'],
  'madhya pradesh': ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain', 'Sagar', 'Hoshangabad', 'Narmadapuram', 'Rewa', 'Satna', 'Dewas', 'Ratlam', 'Katni', 'Singrauli'],
  'maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad', 'Solapur', 'Kolhapur', 'Amravati', 'Navi Mumbai', 'Sangli', 'Jalgaon', 'Akola'],
  'manipur': ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur', 'Ukhrul'],
  'meghalaya': ['Shillong', 'Tura', 'Jowai', 'Nongpoh'],
  'mizoram': ['Aizawl', 'Lunglei', 'Champhai', 'Serchhip'],
  'nagaland': ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Wokha'],
  'odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Berhampur', 'Sambalpur', 'Puri', 'Balasore', 'Bhadrak', 'Baripada'],
  'puducherry': ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
  'punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali', 'Pathankot', 'Hoshiarpur', 'Moga', 'Phagwara'],
  'rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Bhilwara', 'Sikar', 'Bharatpur', 'Pali'],
  'sikkim': ['Gangtok', 'Namchi', 'Gyalshing', 'Mangan'],
  'tamil nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Erode', 'Vellore', 'Thoothukudi', 'Thanjavur'],
  'telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Ramagundam', 'Mahbubnagar', 'Nalgonda'],
  'tripura': ['Agartala', 'Udaipur', 'Dharmanagar', 'Kailashahar'],
  'uttar pradesh': ['Lucknow', 'Noida', 'Kanpur', 'Varanasi', 'Agra', 'Ghaziabad', 'Prayagraj', 'Meerut', 'Bareilly', 'Aligarh', 'Moradabad', 'Gorakhpur', 'Jhansi', 'Mathura'],
  'uttarakhand': ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani', 'Roorkee', 'Nainital', 'Rudrapur', 'Kashipur'],
  'west bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol', 'Kharagpur', 'Darjeeling', 'Malda', 'Bardhaman'],
};

const mergeCityLists = (apiList = [], fallbackList = []) => {
  const seen = new Map();
  [...fallbackList, ...apiList].forEach((city) => {
    const clean = String(city || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, clean);
    }
  });
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
};

export const fetchCountriesList = async () => {
  if (Array.isArray(countriesCache.data) && countriesCache.data.length > 0) {
    return countriesCache.data;
  }

  try {
    const res = await fetch(`${BASE_URL}/countries/iso`);
    if (!res.ok) throw new Error('Failed to load countries');
    const json = await res.json();
    const list = Array.isArray(json?.data)
      ? json.data
          .map((item) => item?.name?.trim())
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      : [];

    if (list.length > 0) {
      countriesCache.data = list;
      return list;
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_COUNTRIES;
};

export const fetchStatesByCountry = async (country) => {
  const cleanCountry = String(country || '').trim();
  if (!cleanCountry) return [];

  const cacheKey = cleanCountry.toLowerCase();
  if (statesCache.has(cacheKey)) {
    return statesCache.get(cacheKey);
  }

  try {
    const res = await fetch(`${BASE_URL}/countries/states`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: cleanCountry }),
    });
    if (!res.ok) throw new Error('Failed to load states');
    const json = await res.json();
    const rawStates = json?.data?.states;
    const list = Array.isArray(rawStates)
      ? rawStates
          .map((s) => s?.name?.trim())
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      : [];

    if (list.length > 0) {
      statesCache.set(cacheKey, list);
      return list;
    }
  } catch {
    // Fallback below
  }

  if (cacheKey === 'india') {
    return FALLBACK_INDIA_STATES;
  }
  return [];
};

const normalizeStateKey = (state) => {
  const s = String(state || '').trim().toLowerCase();
  if (s === 'nct of delhi' || s === 'new delhi') return 'delhi';
  if (s === 'jammu & kashmir') return 'jammu and kashmir';
  if (s === 'andaman & nicobar islands') return 'andaman and nicobar islands';
  if (s === 'dadra & nagar haveli' || s === 'daman & diu' || s === 'dadra and nagar haveli') {
    return 'dadra and nagar haveli and daman and diu';
  }
  return s;
};

export const fetchCitiesByState = async (country, state) => {
  const cleanCountry = String(country || '').trim();
  const cleanState = String(state || '').trim();
  if (!cleanCountry || !cleanState) return [];

  const stateKey = normalizeStateKey(cleanState);
  const fallbackCities = FALLBACK_CITIES_BY_STATE[stateKey] || [];
  const cacheKey = `${cleanCountry.toLowerCase()}|${stateKey}`;
  if (citiesCache.has(cacheKey)) {
    return citiesCache.get(cacheKey);
  }

  try {
    const res = await fetch(`${BASE_URL}/countries/state/cities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: cleanCountry, state: cleanState }),
    });
    if (!res.ok) throw new Error('Failed to load cities');
    const json = await res.json();
    const apiList = Array.isArray(json?.data)
      ? json.data.map((c) => String(c || '').trim()).filter(Boolean)
      : [];

    const merged = mergeCityLists(apiList, fallbackCities);
    if (merged.length > 0) {
      citiesCache.set(cacheKey, merged);
      return merged;
    }
  } catch {
    // Fallback below
  }

  if (fallbackCities.length > 0) {
    const sorted = mergeCityLists([], fallbackCities);
    citiesCache.set(cacheKey, sorted);
    return sorted;
  }

  return [];
};
