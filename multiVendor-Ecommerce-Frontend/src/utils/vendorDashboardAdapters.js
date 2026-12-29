// src/utils/vendorDashboardAdapters.js

/**
 * Format UTC ISO string to IST (Asia/Kolkata) locale representation
 * Format: "DD Mon YYYY, hh:mm A IST"
 * @param {string|null} isoString
 * @returns {string|null}
 */
export const formatToIST = (isoString) => {
  if (!isoString) return null;
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch (e) {
    return null;
  }
};

/**
 * Safely parse a numeric value, returning null if missing or NaN
 * Rule: A real 0 must show as 0; null indicates missing/unavailable.
 * @param {any} val
 * @returns {number|null}
 */
export const getNumericOrNull = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const n = Number(val);
  return isNaN(n) ? null : n;
};

/**
 * Format a numeric change percentage safely.
 * Returns null if change is null/undefined or NaN so UI hides percent and arrow.
 * @param {number|null} val
 * @returns {string|null}
 */
export const formatChangePercent = (val) => {
  const n = getNumericOrNull(val);
  if (n === null) return null;
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1).replace(/\.0$/, '')}%`;
};

/**
 * Map response from GET /api/vendor/dashboard/stats
 * Strictly follows the known schema envelope { success, message, data }.
 * Ignores data.tenders completely.
 *
 * @param {object} response
 * @returns {object|null}
 */
export const mapDashboardStats = (response) => {
  if (!response) return null;
  const data = response?.data?.data ?? response?.data ?? response;
  if (!data || typeof data !== 'object') return null;

  const placed = getNumericOrNull(data.orderStatus?.placed);
  const confirmed = getNumericOrNull(data.orderStatus?.confirmed);
  const shipped = getNumericOrNull(data.orderStatus?.shipped);
  const delivered = getNumericOrNull(data.orderStatus?.delivered);
  const cancelled = getNumericOrNull(data.orderStatus?.cancelled);

  // Open orders = placed + confirmed (0 if both are 0, or null if neither present)
  let openOrders = null;
  if (placed !== null || confirmed !== null) {
    openOrders = (placed ?? 0) + (confirmed ?? 0);
  }

  return {
    period: {
      key: data.period?.key ?? null,
      from: data.period?.from ?? null,
      to: data.period?.to ?? null,
      fromIST: formatToIST(data.period?.from),
      toIST: formatToIST(data.period?.to),
      b2bOnly: Boolean(data.period?.b2bOnly),
    },
    sales: {
      sales: getNumericOrNull(data.sales?.sales),
      orders: getNumericOrNull(data.sales?.orders),
      units: getNumericOrNull(data.sales?.units),
      averageOrderValue: getNumericOrNull(data.sales?.averageOrderValue),
      previous: {
        sales: getNumericOrNull(data.sales?.previous?.sales),
        orders: getNumericOrNull(data.sales?.previous?.orders),
        units: getNumericOrNull(data.sales?.previous?.units),
      },
      change: {
        sales: getNumericOrNull(data.sales?.change?.sales),
        orders: getNumericOrNull(data.sales?.change?.orders),
        units: getNumericOrNull(data.sales?.change?.units),
      },
    },
    orderStatus: {
      placed,
      confirmed,
      shipped,
      delivered,
      cancelled,
      openOrders,
    },
    actionNeeded: {
      toConfirm: getNumericOrNull(data.actionNeeded?.toConfirm),
      toShip: getNumericOrNull(data.actionNeeded?.toShip),
      toSendToWarehouse: getNumericOrNull(data.actionNeeded?.toSendToWarehouse),
      returnRequests: getNumericOrNull(data.actionNeeded?.returnRequests),
    },
    products: {
      total: getNumericOrNull(data.products?.total),
      approved: getNumericOrNull(data.products?.approved),
      pending: getNumericOrNull(data.products?.pending),
      draft: getNumericOrNull(data.products?.draft),
      rejected: getNumericOrNull(data.products?.rejected),
      inactive: getNumericOrNull(data.products?.inactive),
      luxury: {
        requested: getNumericOrNull(data.products?.luxury?.requested),
        approved: getNumericOrNull(data.products?.luxury?.approved),
      },
    },
    inventory: {
      lowStockLimit: getNumericOrNull(data.inventory?.lowStockLimit),
      outOfStock: getNumericOrNull(data.inventory?.outOfStock),
      lowStock: getNumericOrNull(data.inventory?.lowStock),
      lowestItems: Array.isArray(data.inventory?.lowestItems) ? data.inventory.lowestItems : [],
    },
    wallet: {
      available: getNumericOrNull(data.wallet?.available),
      pending: getNumericOrNull(data.wallet?.pending),
      withdrawn: getNumericOrNull(data.wallet?.withdrawn),
      earned: getNumericOrNull(data.wallet?.earned),
    },
    reviews: {
      count: getNumericOrNull(data.reviews?.count),
      averageRating: getNumericOrNull(data.reviews?.averageRating),
      stars: data.reviews?.stars ?? {},
    },
    returns: {
      requested: getNumericOrNull(data.returns?.requested),
      approved: getNumericOrNull(data.returns?.approved),
      amountAtStake: getNumericOrNull(data.returns?.amountAtStake),
    },
    topProducts: Array.isArray(data.topProducts) ? data.topProducts : [],
    recentOrders: Array.isArray(data.recentOrders) ? data.recentOrders : [],
  };
};

/**
 * Map response from GET /api/vendor/sales-analytics
 * Powers the Sales chart. Tolerant adapter following Step B rules.
 *
 * @param {object} response
 * @param {string} period
 * @returns {Array<{ label: string, sales: number, units: number }>}
 */
export const mapSalesAnalytics = (response, period) => {
  // In development only, log raw response once per call for inspection
  if (import.meta.env.DEV) {
    console.log('[sales-analytics raw]', response);
  }

  if (!response) return [];

  const raw = response?.data?.data ?? response?.data ?? response;
  if (!raw) return [];

  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'object') {
    // Check common container array keys
    const candidateKeys = [
      'points',
      'series',
      'buckets',
      'items',
      'data',
      'sales',
      'chartData',
      'timeline',
      'analytics',
    ];
    for (const key of candidateKeys) {
      if (Array.isArray(raw[key])) {
        list = raw[key];
        break;
      }
    }
    // Fallback: search any array field inside raw
    if (list.length === 0) {
      for (const k of Object.keys(raw)) {
        if (Array.isArray(raw[k])) {
          list = raw[k];
          break;
        }
      }
    }
  }

  if (!Array.isArray(list) || list.length === 0) {
    return [];
  }

  return list
    .map((item) => {
      if (!item || typeof item !== 'object') return null;

      // backend field guess: hour, date, day, label, key, bucket, time, timestamp, period, confirm against the real response
      const rawLabel =
        item.hour ??
        item.date ??
        item.day ??
        item.label ??
        item.key ??
        item.bucket ??
        item.time ??
        item.timestamp ??
        item.period ??
        '';

      // backend field guess: sales, revenue, amount, total, grossSales, value, confirm against the real response
      const rawSales =
        item.sales ??
        item.revenue ??
        item.amount ??
        item.total ??
        item.grossSales ??
        item.value ??
        0;

      // backend field guess: units, quantity, count, orders, unitsSold, volume, confirm against the real response
      const rawUnits =
        item.units ??
        item.quantity ??
        item.count ??
        item.orders ??
        item.unitsSold ??
        item.volume ??
        0;

      const salesNum = Number(rawSales);
      const unitsNum = Number(rawUnits);

      return {
        label: String(rawLabel ?? ''),
        sales: isNaN(salesNum) ? 0 : salesNum,
        units: isNaN(unitsNum) ? 0 : unitsNum,
      };
    })
    .filter(Boolean);
};

