import { useCallback, useEffect, useState } from 'react';

const HEALTH_TIMEOUT_MS = 3000;

export async function fetchBundleAndHealth(signal) {
  // Optional telemetry must not keep the entire profile loading indefinitely.
  const healthDeadline = AbortSignal.timeout(HEALTH_TIMEOUT_MS);
  const healthSignal = signal ? AbortSignal.any([signal, healthDeadline]) : healthDeadline;
  const [bundleRes, healthJson] = await Promise.all([
    fetch('/api/bundle', { signal }),
    fetch('/api/health', { signal: healthSignal })
      .then((res) => res.ok ? res.json() : null)
      .catch((error) => {
        // Telemetry is optional; cancellation of the load is not.
        if (signal?.aborted) throw error;
        return null;
      }),
  ]);

  if (!bundleRes.ok) {
    throw new Error(`Profile API returned HTTP ${bundleRes.status}`);
  }

  const bundleJson = await bundleRes.json();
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
