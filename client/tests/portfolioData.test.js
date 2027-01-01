import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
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

// Use a real, abortable HTTP response: a telemetry server can stall either
// before sending headers or while streaming its JSON body.
for (const sendHeaders of [false, true]) {
  it(`loads the bundle when health stalls ${sendHeaders ? 'during the body' : 'before headers'}`, async (t) => {
    const server = createServer((_req, res) => {
      if (sendHeaders) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.write('{');
      }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => {
      server.closeAllConnections();
      server.close();
    });

    const nativeFetch = globalThis.fetch;
    t.mock.method(globalThis, 'fetch', (url, options) =>
      url === '/api/bundle'
        ? Promise.resolve(Response.json(bundle))
        : nativeFetch(`http://127.0.0.1:${server.address().port}/health`, options));

    // The caller's later deadline keeps the regression bounded even before
    // the fix; it must not be reached while waiting for optional telemetry.
    const signal = AbortSignal.timeout(4500);
    assert.deepEqual(await fetchBundleAndHealth(signal), {
      bundleJson: bundle, healthJson: null,
    });
    assert.equal(signal.aborted, false);
  });
}
