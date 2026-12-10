export function AboutSection({ identity, highlights }) {
  const configText = JSON.stringify(
    {
      developer: identity.name,
      role: identity.role,
      ...identity.configSnippet,
    },
    null,
    2
  );

  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="section-kicker">// 01. SYSTEM OVERVIEW</p>
            <h2 id="about-heading" className="section-title">
              Engineering Profile &amp; Philosophy
            </h2>
          </div>
        </div>

        {highlights?.length > 0 && (
          <div className="highlights-grid">
            {highlights.map((item) => (
              <article key={item.id} className="surface-card">
                <p className="highlight-label">{item.label}</p>
                <p className="highlight-value">{item.value}</p>
                <p className="highlight-detail">{item.detail}</p>
              </article>
            ))}
          </div>
        )}

        <div className="about-grid">
          <div className="surface-card">
            <h3 className="mono" style={{ marginTop: 0 }}>
              cat ~/about.md
            </h3>
            {(identity.summary || []).map((paragraph, index) => (
              <p
                key={index}
                style={{
                  color: 'var(--text-secondary)',
                  marginBottom: index === identity.summary.length - 1 ? 0 : '0.9rem',
                }}
              >
                {paragraph}
              </p>
            ))}
          </div>

          <div className="code-panel">
            <div className="code-panel__bar">
              <span>geo.config.json</span>
              <span>served via /api/profile</span>
            </div>
            <pre className="code-panel__pre">
              <code>{configText}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
