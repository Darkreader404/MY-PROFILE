import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Play } from 'lucide-react';

const ENDPOINTS = [
  '/api/health',
  '/api/profile',
  '/api/projects?featured=true',
  '/api/skills?category=backend',
  '/api/experience',
];

export function ApiExplorerSection({ identity }) {
  const [activeEndpoint, setActiveEndpoint] = useState(ENDPOINTS[0]);
  const [responseText, setResponseText] = useState('');
  const [meta, setMeta] = useState({ status: null, latencyMs: null, error: null });
  const [loading, setLoading] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const activeControllerRef = useRef(null);

  const executeRequest = useCallback(async (endpoint, signal) => {
    const started = performance.now();
    const res = await fetch(endpoint, { signal });
    const latencyMs = Math.round(performance.now() - started);
    const json = await res.json();
    return {
      text: JSON.stringify(json, null, 2),
      status: res.status,
      latencyMs,
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const result = await executeRequest(ENDPOINTS[0], controller.signal);
        if (controller.signal.aborted) return;
        setResponseText(result.text);
        setMeta({ status: result.status, latencyMs: result.latencyMs, error: null });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setMeta({ status: null, latencyMs: null, error: err.message || 'Request failed' });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [executeRequest]);

  const runRequest = async (endpoint) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    setActiveEndpoint(endpoint);
    setLoading(true);
    setMeta({ status: null, latencyMs: null, error: null });

    try {
      const result = await executeRequest(endpoint, controller.signal);
      if (controller.signal.aborted) return;
      setResponseText(result.text);
      setMeta({ status: result.status, latencyMs: result.latencyMs, error: null });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setMeta({
        status: null,
        latencyMs: null,
        error: err.message || 'Request failed',
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  const email = identity?.links?.email || 'hello@geo.dev';

  const copyEmail = async () => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Ignore clipboard permissions error.
    }
  };

  return (
    <section id="api" className="section" aria-labelledby="api-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="section-kicker">// 05. LIVE NODE.JS API &amp; LINKS</p>
            <h2 id="api-heading" className="section-title">
              Inspect the Backend &amp; Connect
            </h2>
            <p className="section-subtitle">
              Every section on this site is served dynamically from Express JSON endpoints backed by <code className="mono">server/data/profile.json</code>.
            </p>
          </div>
        </div>

        <div className="api-grid">
          <div className="surface-card">
            <div className="endpoint-tabs" role="group" aria-label="Select Node.js API endpoint">
              {ENDPOINTS.map((endpoint) => (
                <button
                  key={endpoint}
                  type="button"
                  className="filter-pill"
                  aria-pressed={activeEndpoint === endpoint}
                  onClick={() => runRequest(endpoint)}
                >
                  {endpoint}
                </button>
              ))}
            </div>

            <div className="code-panel">
              <div className="code-panel__bar">
                <span>
                  GET {activeEndpoint}
                  {meta.status ? ` · HTTP ${meta.status}` : ''}
                  {meta.latencyMs !== null ? ` · ${meta.latencyMs}ms` : ''}
                </span>
                <button
                  type="button"
                  className="quick-cmd"
                  onClick={() => runRequest(activeEndpoint)}
                  disabled={loading}
                >
                  <Play size={12} aria-hidden="true" /> {loading ? 'Running...' : 'Re-run'}
                </button>
              </div>
              <pre className="code-panel__pre" style={{ maxBlockSize: '300px', overflowY: 'auto' }}>
                <code>
                  {meta.error
                    ? `Error: ${meta.error}`
                    : responseText || 'Loading response...'}
                </code>
              </pre>
            </div>
          </div>

          <aside className="surface-card" aria-label="Contact links">
            <h3 className="mono" style={{ marginTop: 0 }}>
              contact --links
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              Reach out for full-stack JavaScript builds, API architecture, or open-source collaboration.
            </p>

            <ul className="contact-list">
              <li className="contact-item">
                <div>
                  <span className="field-label" style={{ marginBottom: 0 }}>
                    Email
                  </span>
                  <a className="mono" href={`mailto:${email}`} style={{ color: 'var(--text-primary)' }}>
                    {email}
                  </a>
                </div>
                <button type="button" className="btn btn--sm" onClick={copyEmail}>
                  {copiedEmail ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </li>

              {identity?.links?.github && (
                <li className="contact-item">
                  <div>
                    <span className="field-label" style={{ marginBottom: 0 }}>
                      GitHub
                    </span>
                    <span className="mono" style={{ fontSize: '0.86rem' }}>
                      {identity.links.github.replace('https://', '')}
                    </span>
                  </div>
                  <a
                    className="btn btn--sm"
                    href={identity.links.github}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>Open</span>
                  </a>
                </li>
              )}

              {identity?.links?.linkedin && (
                <li className="contact-item">
                  <div>
                    <span className="field-label" style={{ marginBottom: 0 }}>
                      LinkedIn
                    </span>
                    <span className="mono" style={{ fontSize: '0.86rem' }}>
                      {identity.links.linkedin.replace('https://', '')}
                    </span>
                  </div>
                  <a
                    className="btn btn--sm"
                    href={identity.links.linkedin}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>Open</span>
                  </a>
                </li>
              )}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
