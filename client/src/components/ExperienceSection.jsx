export function ExperienceSection({ experience = [] }) {
  return (
    <section id="experience" className="section" aria-labelledby="experience-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="section-kicker">// 04. COMMIT LOG</p>
            <h2 id="experience-heading" className="section-title">
              Experience &amp; Engineering Timeline
            </h2>
            <p className="section-subtitle">
              Formatted like <code className="mono">git log --graph --decorate</code> from <code className="mono">GET /api/experience</code>.
            </p>
          </div>
        </div>

        <ol className="git-timeline">
          {experience.map((item) => (
            <li key={item.commit} className="git-entry">
              <div className="git-entry__header">
                <span className="git-hash">{item.commit}</span>
                <span className="git-ref">{item.ref}</span>
                <span className="git-period">{item.period}</span>
              </div>

              <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.15rem' }}>
                {item.role}
              </h3>
              <p
                className="mono"
                style={{
                  margin: '0.25rem 0 0.75rem',
                  fontSize: '0.86rem',
                  color: 'var(--accent-cyan)',
                }}
              >
                {item.organization}
              </p>

              <p style={{ margin: '0 0 0.75rem', color: 'var(--text-secondary)' }}>
                {item.summary}
              </p>

              {item.highlights?.length > 0 && (
                <ul
                  style={{
                    margin: '0 0 0.9rem',
                    paddingInlineStart: '1.2rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {item.highlights.map((bullet, idx) => (
                    <li key={idx} style={{ marginBlockEnd: '0.3rem' }}>
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}

              <ul className="tag-list" aria-label={`${item.role} stack`}>
                {(item.stack || []).map((tech) => (
                  <li key={tech} className="tag-chip">
                    {tech}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
