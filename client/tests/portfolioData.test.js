import { it } from 'node:test';
import assert from 'node:assert/strict';
import { fetchBundleAndHealth } from '../src/hooks/usePortfolioData.js';

const bundle = { identity: { name: 'Example Developer' }, projects: [] };
const health = { ok: true, nodeVersion: 'v22.0.0' };

function simulateResponses(t, healthResponse, bundleResponse = () => Response.json(bundle)) {
  t.mock.method(globalThis, 'fetch', async (url, { signal } = {}) => {
    signal?.throwIfAborted();
    if (url === '/api/bundle') return bundleResponse();
    if (url === '/api/health') return healthResponse();
    throw new Error('Unexpected request');
  });
}

it('loads profile even when optional health telemetry cannot be reached', async (t) => {
  simulateResponses(t, () => { throw new TypeError('Failed to fetch'); });
  assert.deepEqual(await fetchBundleAndHealth(), { bundleJson: bundle, healthJson: null });
});

it('loads profile even when health telemetry returns malformed JSON', async (t) => {
  simulateResponses(t, () => new Response('not JSON'));
  assert.deepEqual(await fetchBundleAndHealth(), { bundleJson: bundle, healthJson: null });
});

it('loads profile when the health endpoint reports an HTTP error', async (t) => {
  simulateResponses(t, () => new Response(null, { status: 503 }));
  assert.deepEqual(await fetchBundleAndHealth(), { bundleJson: bundle, healthJson: null });
});

it('returns live health telemetry when both endpoints succeed', async (t) => {
  simulateResponses(t, () => Response.json(health));
  assert.deepEqual(await fetchBundleAndHealth(), { bundleJson: bundle, healthJson: health });
});

it('still reports a failure from the required profile endpoint', async (t) => {
  simulateResponses(t, () => Response.json(health), () => new Response(null, { status: 503 }));
  await assert.rejects(fetchBundleAndHealth(), /Profile API returned HTTP 503/);
});

it('does not swallow cancellation of the profile request', async (t) => {
  simulateResponses(t, () => Response.json(health));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(fetchBundleAndHealth(controller.signal), { name: 'AbortError' });
});
