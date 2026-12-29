import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const DEFAULT_COLLECTIONS = {
  users: [],
  vendors: [],
  influencers: [],
  admins: [],
  subadmins: [],
  categories: [],
  subcategories: [],
  products: [],
  variants: [],
  banners: [],
  luxuryAds: [],
  addresses: [],
  wishlists: [],
  carts: [],
  orders: [],
  subOrders: [],
  shipments: [],
  vendorOrders: [],
  reviews: [],
  refunds: [],
  supportTickets: [],
  transactions: [],
  wallets: [],
  walletEntries: [],
  payouts: [],
  withdrawals: [],
  commissionRates: [
    { _id: '660000000000000000000001', level: 1, percent: 5 },
    { _id: '660000000000000000000002', level: 2, percent: 3 },
    { _id: '660000000000000000000003', level: 3, percent: 2 },
  ],
  commissions: [],
  tenders: [],
  influencerVideos: [],
  influencerClicks: [],
  influencerSales: [],
  coupons: [],
  notifications: [],
  fcmTokens: [],
  otps: [],
  topProducts: [],
  settings: [
    {
      _id: '660000000000000000000099',
      siteName: 'Vendora Luxury & Classic',
      defaultCommissionPercent: 10,
      luxuryCommissionPercent: 15,
      autoPayoutEnabled: false,
      minWithdrawalAmount: 100,
      codEnabled: true,
      onlinePaymentEnabled: true,
      taxRate: 18,
      shippingCharge: 0,
      freeShippingAbove: 999,
    },
  ],
};

let db = null;
let lastLoadedMtime = 0;

function ensureDbLoaded() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_PATH)) {
    const mtime = fs.statSync(DB_PATH).mtimeMs;
    if (db && mtime <= lastLoadedMtime) return db;
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      db = { ...structuredClone(DEFAULT_COLLECTIONS), ...parsed };
      lastLoadedMtime = mtime;
    } catch {
      if (!db) db = structuredClone(DEFAULT_COLLECTIONS);
    }
  } else if (!db) {
    db = structuredClone(DEFAULT_COLLECTIONS);
    saveDb();
  }
  return db;
}

export function saveDb() {
  if (!db) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  lastLoadedMtime = fs.statSync(DB_PATH).mtimeMs;
}

export function generateObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

export function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id);
}

export function getCollection(name) {
  const store = ensureDbLoaded();
  if (!store[name]) {
    store[name] = [];
  }
  return store[name];
}

export function find(col, predicate = null) {
  const items = getCollection(col);
  if (!predicate) return [...items];
  return items.filter(predicate);
}

export function findOne(col, predicate) {
  return getCollection(col).find(predicate) || null;
}

export function findById(col, id) {
  if (!id) return null;
  const sid = String(id);
  return getCollection(col).find((doc) => String(doc._id) === sid) || null;
}

export function insert(col, doc) {
  const items = getCollection(col);
  const now = new Date().toISOString();
  const newDoc = {
    _id: doc._id || generateObjectId(),
    ...doc,
    createdAt: doc.createdAt || now,
    updatedAt: doc.updatedAt || now,
  };
  items.push(newDoc);
  saveDb();
  return newDoc;
}

export function updateById(col, id, patch) {
  const items = getCollection(col);
  const sid = String(id);
  const idx = items.findIndex((d) => String(d._id) === sid);
  if (idx === -1) return null;
  const updated = {
    ...items[idx],
    ...patch,
    _id: items[idx]._id,
    updatedAt: new Date().toISOString(),
  };
  items[idx] = updated;
  saveDb();
  return updated;
}

export function deleteById(col, id) {
  const items = getCollection(col);
  const sid = String(id);
  const idx = items.findIndex((d) => String(d._id) === sid);
  if (idx === -1) return null;
  const [removed] = items.splice(idx, 1);
  saveDb();
  return removed;
}

export function deleteMany(col, predicate) {
  const items = getCollection(col);
  const before = items.length;
  const kept = items.filter((item) => !predicate(item));
  const store = ensureDbLoaded();
  store[col] = kept;
  if (kept.length !== before) saveDb();
  return before - kept.length;
}

export function replaceCollection(col, newItems) {
  const store = ensureDbLoaded();
  store[col] = newItems;
  saveDb();
  return store[col];
}
