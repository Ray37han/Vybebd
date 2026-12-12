import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';

const ThemeContext = createContext(null);

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('vybe_theme_manual');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function getInitialMotion() {
  try {
    const saved = localStorage.getItem('vybe_motion');
    if (saved === 'live' || saved === 'reduced') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'reduced';
  }
  return 'live';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);
  const [motionMode, setMotionModeState] = useState(getInitialMotion);

  // Sync DOM attributes & meta theme-color (without locking manual override on initial mount)
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0B0C' : '#FFFFFF');
    }
    window.dispatchEvent(new Event('themeChange'));
  }, [theme]);

  // Follow live OS / device light-dark switches automatically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsThemeChange = (e) => {
      try {
        localStorage.removeItem('vybe_theme_manual');
      } catch {
        // ignore
      }
      setThemeState(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handleOsThemeChange);
    return () => mq.removeEventListener('change', handleOsThemeChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-motion', motionMode);
    try {
      localStorage.setItem('vybe_motion', motionMode);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event('motionChange'));
  }, [motionMode]);

  const setTheme = useCallback((next) => {
    const normalized = next === 'dark' ? 'dark' : 'light';
    try {
      localStorage.setItem('vybe_theme_manual', normalized);
    } catch {
      // ignore
    }
    setThemeState(normalized);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('vybe_theme_manual', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleMotion = useCallback(() => {
    setMotionModeState((prev) => (prev === 'live' ? 'reduced' : 'live'));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      darkMode: theme === 'dark',
      setTheme,
      toggleTheme,
      motionMode,
      isReducedMotion: motionMode === 'reduced',
      setMotionMode: setMotionModeState,
      toggleMotion,
    }),
    [theme, setTheme, toggleTheme, motionMode, toggleMotion]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: 'light',
      darkMode: false,
      setTheme: () => {},
      toggleTheme: () => {},
      motionMode: 'live',
      isReducedMotion: false,
      setMotionMode: () => {},
      toggleMotion: () => {},
    };
  }
  return ctx;
}
