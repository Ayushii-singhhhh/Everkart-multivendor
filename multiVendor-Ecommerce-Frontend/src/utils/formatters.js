export const formatCurrency = (amount, currency = 'INR') => {
  const num = Number(amount);
  const safeNum = isNaN(num) ? 0 : num;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safeNum);
};

export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

export const maskAddressOrAccount = (str) => {
  if (!str || str.length < 8) return '****';
  return `${str.slice(0, 4)}...${str.slice(-4)}`;
};

export const capitalizeFirst = (val) => {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

const HARDCODED_BOILERPLATE_DESCRIPTIONS = new Set([
  'exquisite luxury craftsmanship with provenance documentation.',
  'hand-finished luxury article constructed using certified haute horlogerie/metallurgy standards.',
]);

export const sanitizeProductDescription = (desc) => {
  if (typeof desc !== 'string') return '';
  const trimmed = desc.trim();
  if (!trimmed) return '';
  if (HARDCODED_BOILERPLATE_DESCRIPTIONS.has(trimmed.toLowerCase())) {
    return '';
  }
  return trimmed;
};

