import { useCallback, useEffect, useState } from 'react';

async function fetchBundleAndHealth(signal) {
  const [bundleRes, healthRes] = await Promise.all([
    fetch('/api/bundle', { signal }),
    fetch('/api/health', { signal }),
  ]);

  if (!bundleRes.ok) {
    throw new Error(`Profile API returned HTTP ${bundleRes.status}`);
  }

  const bundleJson = await bundleRes.json();
  const healthJson = healthRes.ok ? await healthRes.json() : null;
  return { bundleJson, healthJson };
}

/**
 * Fetches the full profile bundle and live Node.js API health status.
 */
export function usePortfolioData() {
  const [bundle, setBundle] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const { bundleJson, healthJson } = await fetchBundleAndHealth(controller.signal);
        if (controller.signal.aborted) return;
        setBundle(bundleJson);
        setHealth(healthJson);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load profile data from Node.js API.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { bundleJson, healthJson } = await fetchBundleAndHealth();
      setBundle(bundleJson);
      setHealth(healthJson);
    } catch (err) {
      setError(err.message || 'Failed to load profile data from Node.js API.');
    } finally {
      setLoading(false);
    }
  }, []);

  const pingHealth = useCallback(async () => {
    const started = performance.now();
    const res = await fetch('/api/health');
    const elapsedMs = Math.round(performance.now() - started);
    if (!res.ok) {
      throw new Error(`Health check failed (${res.status})`);
    }
    const data = await res.json();
    setHealth(data);
    return { ...data, latencyMs: elapsedMs };
  }, []);

  return {
    bundle,
    health,
    loading,
    error,
    reload,
    pingHealth,
  };
}
