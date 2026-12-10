import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'color-scheme';
const VALID_MODES = new Set(['light', 'dark']);

function readStoredMode() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return VALID_MODES.has(val) ? val : 'system';
  } catch {
    return 'system';
  }
}

function getSystemScheme() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncMetaTag(mode) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', mode === 'system' ? 'light dark' : mode);
  }
}

/**
 * Manages a 3-state color-scheme preference (system | light | dark) synced with
 * <meta name="color-scheme">, localStorage, system preference updates, and other tabs.
 */
export function useColorScheme() {
  const [preference, setPreference] = useState(readStoredMode);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);

  const setColorScheme = useCallback((nextMode) => {
    const normalized = VALID_MODES.has(nextMode) ? nextMode : 'system';
    setPreference(normalized);
    syncMetaTag(normalized);

    try {
      if (normalized === 'system') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch {
      // Ignore storage errors when site data is blocked.
    }
  }, []);

  useEffect(() => {
    syncMetaTag(preference);
  }, [preference]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (event) => {
      setSystemScheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleMediaChange);

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        const next = VALID_MODES.has(event.newValue) ? event.newValue : 'system';
        setPreference(next);
        syncMetaTag(next);
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      media.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const resolvedScheme = preference === 'system' ? systemScheme : preference;

  return {
    preference,
    systemScheme,
    resolvedScheme,
    setColorScheme,
  };
}
