const DEFAULT_PROD_API_URL = 'https://api.vybe.bd/api';
const DEFAULT_DEV_API_URL = 'http://localhost:5001/api';

function resolveApiBase() {
  const envUrl = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (envUrl && !envUrl.startsWith('/')) {
    return envUrl;
  }
  return import.meta.env.PROD ? DEFAULT_PROD_API_URL : DEFAULT_DEV_API_URL;
}

export const API_BASE_URL = resolveApiBase();
export const SOCKET_URL =
  (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '') ||
  API_BASE_URL.replace(/\/api$/, '');
