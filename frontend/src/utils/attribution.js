const STORAGE_KEY = 'vybe_attribution';
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const TRACKED_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid'];

function hasCookie(name) {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((c) => c.trim().startsWith(`${name}=`));
}

/**
 * Inspect window.location.search for UTM params and fbclid.
 * Only writes to localStorage when at least one tracked param is present,
 * preserving existing attribution across internal SPA navigations.
 */
export function captureAttribution() {
  if (typeof window === 'undefined') return {};

  try {
    const params = new URLSearchParams(window.location.search || '');
    const captured = {};
    let foundAny = false;

    for (const key of TRACKED_PARAMS) {
      const val = params.get(key);
      if (val && val.trim()) {
        captured[key] = val.trim();
        foundAny = true;
      }
    }

    if (!foundAny) {
      return getAttribution();
    }

    const now = Date.now();
    const existing = getAttribution();
    const record = {
      ...existing,
      ...captured,
      landingPage: window.location.pathname + window.location.search,
      referrer: document.referrer || existing.referrer || '',
      capturedAt: now,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));

    if (captured.fbclid && !hasCookie('_fbc')) {
      const fbcVal = `fb.1.${now}.${captured.fbclid}`;
      document.cookie = `_fbc=${fbcVal}; path=/; max-age=7776000; SameSite=Lax`;
    }

    return record;
  } catch {
    return {};
  }
}

/**
 * Retrieve stored attribution if present and within the 30-day TTL.
 */
export function getAttribution() {
  if (typeof window === 'undefined') return {};

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      window.localStorage.removeItem(STORAGE_KEY);
      return {};
    }

    if (!parsed.capturedAt || Date.now() - Number(parsed.capturedAt) > TTL_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return {};
    }

    return parsed;
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    return {};
  }
}
