const DEFAULT_PROD_API_URL = 'https://api.vybe.bd/api';
const DEFAULT_DEV_API_URL = 'http://localhost:5001/api';
const STALE_API_HOSTS = ['vybebd.store', 'onrender.com'];

function resolveApiBase() {
  const envUrl = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const isStale = STALE_API_HOSTS.some((host) => envUrl.includes(host));
  if (envUrl && !envUrl.startsWith('/') && !isStale) {
    return envUrl;
  }
  return import.meta.env.PROD ? DEFAULT_PROD_API_URL : DEFAULT_DEV_API_URL;
}

export const API_BASE_URL = resolveApiBase();
const envSocketUrl = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '');
const isStaleSocket = STALE_API_HOSTS.some((host) => envSocketUrl.includes(host));
export const SOCKET_URL =
  envSocketUrl && !isStaleSocket ? envSocketUrl : API_BASE_URL.replace(/\/api$/, '');
