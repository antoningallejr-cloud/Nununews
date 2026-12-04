// Normalizace URL: bez #fragmentu a bez sledovacích parametrů, aby se stejný článek
// s různými odkazy nepočítal dvakrát.

const TRACKING_PARAMS = new Set(['fbclid', 'gclid', 'mc_cid', 'mc_eid']);

export function normalizeUrl(raw) {
  if (!raw) return '';
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    return String(raw).trim().split('#')[0];
  }
  u.hash = '';
  for (const key of [...u.searchParams.keys()]) {
    const k = key.toLowerCase();
    if (k.startsWith('utm_') || TRACKING_PARAMS.has(k)) u.searchParams.delete(key);
  }
  return u.toString();
}

export function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}
