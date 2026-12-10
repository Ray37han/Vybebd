/**
 * Analytics Context & Provider
 *
 * Manages:
 * - Visitor session ID (persistent per browser)
 * - Socket.IO connection for real-time active visitor count
 * - Page view tracking on route change
 * - Product event tracking helper
 *
 * All tracking is fire-and-forget — it never blocks UI interactions.
 */

import { createContext, useContext, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/index';
import { getAttribution } from '../utils/attribution';

const AnalyticsContext = createContext(null);

// Resolve API/socket URL robustly for production deploys.
const PRODUCTION_API_URL = 'https://vybe-backend-93eu.onrender.com/api';

function resolveApiBase() {
  if (import.meta.env.PROD) {
    return PRODUCTION_API_URL;
  }
  const envUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (!envUrl || envUrl.startsWith('/')) {
    return 'http://localhost:5001/api';
  }
  return envUrl;
}

const API_BASE = resolveApiBase();
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || '').trim() || API_BASE.replace(/\/api$/, '');

/**
 * Generate or retrieve a persistent session ID for this browser.
 * Uses sessionStorage so each tab gets a unique ID, but IDs survive refreshes.
 */
function getOrCreateSessionId() {
  const storageKey = 'vybe_sid';
  let sid = sessionStorage.getItem(storageKey);
  if (!sid) {
    sid = `${Date.now()}-${Math.random().toString(36).substring(2, 12)}`;
    sessionStorage.setItem(storageKey, sid);
  }
  return sid;
}

/**
 * Non-blocking fetch wrapper — never throws, never awaited by caller
 */
async function fireAndForget(url, body) {
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
  } catch {
    // Silently ignore network errors — analytics must never break the app
  }
}

export function AnalyticsProvider({ children }) {
  const location = useLocation();
  const { user } = useAuthStore();

  const sessionId = useRef(getOrCreateSessionId());
  const socketRef = useRef(null);
  const pageEntryTime = useRef(Date.now());
  const prevPath = useRef(null);

  // ── Socket.IO connection (deferred off critical path) ───────────────────────
  useEffect(() => {
    let cancelled = false;
    let heartbeat = null;
    let idleId = null;

    const connectSocket = async () => {
      try {
        const { io } = await import('socket.io-client');
        if (cancelled) return;
        const socket = io(SOCKET_URL, {
          query: { sessionId: sessionId.current },
          transports: ['polling', 'websocket'],
          upgrade: true,
          reconnectionDelay: 2000,
          reconnectionDelayMax: 10000,
          reconnectionAttempts: Infinity,
          timeout: 20000,
          autoConnect: true,
        });

        socketRef.current = socket;
        heartbeat = setInterval(() => {
          socket.emit('heartbeat');
        }, 30_000);
      } catch {
        // Non-fatal: visitor counting is optional
      }
    };

    const timer = setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(connectSocket, { timeout: 2000 });
      } else {
        connectSocket();
      }
    }, 2000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (heartbeat) clearInterval(heartbeat);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []); // only once on mount

  // ── Session registration (deferred slightly to prioritize first paint) ───────
  useEffect(() => {
    const t = setTimeout(() => {
      fireAndForget(`${API_BASE}/analytics/session`, {
        sessionId: sessionId.current,
        userId: user?._id || null,
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [user?._id]);

  // ── Page duration tracking on route change (PageView fired by metaPixel.js) ─
  useEffect(() => {
    const currentPath = location.pathname + location.search;

    // Record duration spent on the previous page before switching
    if (prevPath.current !== null && prevPath.current !== currentPath) {
      const duration = Math.round((Date.now() - pageEntryTime.current) / 1000);
      fireAndForget(`${API_BASE}/analytics/pageview`, {
        sessionId: sessionId.current,
        userId: user?._id || null,
        url: window.location.href,
        path: prevPath.current,
        title: document.title,
        referrer: document.referrer,
        duration,
      });
    }

    pageEntryTime.current = Date.now();
    prevPath.current = currentPath;
  }, [location.pathname, location.search]);

  // ── Product event tracker (exposed via context) ──────────────────────────────
  const trackEvent = useCallback((eventType, data = {}) => {
    fireAndForget(`${API_BASE}/analytics/event`, {
      sessionId: sessionId.current,
      userId: user?._id || null,
      eventType,
      attribution: getAttribution(),
      ...data,
    });
  }, [user?._id]);

  const value = useMemo(() => ({
    sessionId: sessionId.current,
    socket: socketRef,
    trackEvent,
  }), [trackEvent]);

  return (
    <AnalyticsContext.Provider value={value}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) throw new Error('useAnalytics must be used inside <AnalyticsProvider>');
  return ctx;
}
