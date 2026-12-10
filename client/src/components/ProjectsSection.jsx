import { useEffect, useId, useMemo, useState } from 'react';
import { ExternalLink, FolderGit2, RotateCcw } from 'lucide-react';

export function ProjectsSection({ initialProjects = [], onInspectProject }) {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const [filteredProjects, setFilteredProjects] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isFiltered = Boolean(query.trim()) || selectedTag !== 'All' || featuredOnly;
  const projects = isFiltered && filteredProjects !== null ? filteredProjects : initialProjects;

  const allTags = useMemo(() => {
    const tags = new Set(['All']);
    for (const project of initialProjects) {
      for (const item of project.stack || []) {
        tags.add(item);
      }
    }
    return Array.from(tags);
  }, [initialProjects]);

  useEffect(() => {
    if (!isFiltered) {
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedTag !== 'All') params.set('tag', selectedTag);
        if (featuredOnly) params.set('featured', 'true');
        if (query.trim()) params.set('q', query.trim());

        const qs = params.toString();
        const res = await fetch(`/api/projects${qs ? `?${qs}` : ''}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Projects API returned HTTP ${res.status}`);
        }
        const data = await res.json();
        setFilteredProjects(Array.isArray(data.items) ? data.items : []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Unable to query /api/projects.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isFiltered, query, selectedTag, featuredOnly]);

  const resetFilters = () => {
    setQuery('');
    setSelectedTag('All');
    setFeaturedOnly(false);
    setFilteredProjects(null);
    setError(null);
    setLoading(false);
  };

  return (
    <section id="projects" className="section" aria-labelledby="projects-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="section-kicker">// 03. SELECTED BUILDS</p>
            <h2 id="projects-heading" className="section-title">
              Projects &amp; Case Studies
            </h2>
            <p className="section-subtitle">
              Queried dynamically from <code className="mono">GET /api/projects</code>. Click any build to inspect its architecture notes.
            </p>
          </div>
          <span className="api-pill" aria-live="polite">
            {loading ? 'Querying /api/projects...' : `${projects.length} matching builds`}
          </span>
        </div>

        <div className="projects-controls">
          <div className="search-field">
            <label htmlFor={searchId} className="field-label">
              grep projects (title, summary, or stack)
            </label>
            <input
              id={searchId}
              type="search"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Express, SSE, Worker Threads, Dialog..."
              autoComplete="off"
            />
          </div>

          <button
            type="button"
            className="filter-pill"
            aria-pressed={featuredOnly}
            onClick={() => setFeaturedOnly((prev) => !prev)}
          >
            <span>--featured</span>
          </button>

          {isFiltered && (
            <button type="button" className="btn btn--sm" onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="filter-row" role="group" aria-label="Filter projects by technology">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="filter-pill"
              aria-pressed={selectedTag === tag}
              onClick={() => setSelectedTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        {error ? (
          <div className="empty-state" role="alert">
            <p className="mono" style={{ marginTop: 0 }}>
              Error loading projects: {error}
            </p>
            <button type="button" className="btn" onClick={resetFilters}>
              Retry query
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <p className="mono" style={{ marginTop: 0 }}>
              No projects matched the current filter criteria.
            </p>
            <button type="button" className="btn" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => (
              <article key={project.slug} className="project-card">
                <div className="project-card__meta">
                  <span>
                    {project.category} · {project.year}
                  </span>
                  <span className="project-card__status">{project.status}</span>
                </div>

                <div>
                  <h3 className="project-card__title">{project.title}</h3>
                  <p className="project-card__tagline">{project.tagline}</p>
                </div>

                <p className="project-card__summary">{project.summary}</p>

                <div>
                  <ul className="tag-list" aria-label={`${project.title} stack`}>
                    {(project.stack || []).map((tech) => (
                      <li key={tech} className="tag-chip">
                        {tech}
                      </li>
                    ))}
                  </ul>

                  <div className="project-card__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => onInspectProject(project.slug)}
                    >
                      Inspect Details
                    </button>
                    {project.repoUrl && (
                      <a
                        className="btn btn--sm"
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FolderGit2 size={14} aria-hidden="true" />
                        <span>Source</span>
                      </a>
                    )}
                    {project.liveUrl && (
                      <a
                        className="btn btn--sm"
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        <span>Demo</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
