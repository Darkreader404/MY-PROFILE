import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, Braces, MapPin, Terminal } from 'lucide-react';
import { AboutSection } from './components/AboutSection.jsx';
import { ApiExplorerSection } from './components/ApiExplorerSection.jsx';
import { ExperienceSection } from './components/ExperienceSection.jsx';
import { HeaderNav } from './components/HeaderNav.jsx';
import { InteractiveTerminal } from './components/InteractiveTerminal.jsx';
import { ProjectModal } from './components/ProjectModal.jsx';
import { ProjectsSection } from './components/ProjectsSection.jsx';
import { SkillsMatrix } from './components/SkillsMatrix.jsx';
import { useColorScheme } from './hooks/useColorScheme.js';
import { usePortfolioData } from './hooks/usePortfolioData.js';

export default function App() {
  const { bundle, health, loading, error, reload, pingHealth } = usePortfolioData();
  const { preference, systemScheme, setColorScheme } = useColorScheme();
  const [selectedSlug, setSelectedSlug] = useState(null);
  const terminalInputRef = useRef(null);

  const selectedProject = useMemo(() => {
    if (!selectedSlug || !bundle?.projects) return null;
    return bundle.projects.find((p) => p.slug === selectedSlug) || null;
  }, [bundle, selectedSlug]);

  const focusTerminal = useCallback(() => {
    const input = terminalInputRef.current;
    if (!input) return;
    input.scrollIntoView({ block: 'center' });
    input.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        focusTerminal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusTerminal]);

  useEffect(() => {
    if (!bundle?.identity) return;
    if (selectedProject) {
      document.title = `${selectedProject.title} | ${bundle.identity.name}`;
    } else {
      document.title = `${bundle.identity.name} | ${bundle.identity.role}`;
    }
  }, [bundle, selectedProject]);

  const identity = bundle?.identity;

  return (
    <div id="top">
      <HeaderNav
        identity={identity}
        health={health}
        preference={preference}
        systemScheme={systemScheme}
        onSelectTheme={setColorScheme}
        onFocusTerminal={focusTerminal}
      />

      <main>
        {loading && !bundle ? (
          <section className="section container" aria-label="Loading developer profile">
            <div className="surface-card">
              <p className="mono" style={{ marginTop: 0 }}>
                Connecting to Node.js profile API...
              </p>
              <progress aria-label="Loading profile bundle" />
            </div>
          </section>
        ) : error && !bundle ? (
          <section className="section container" aria-label="Profile API connection error">
            <div className="empty-state" role="alert">
              <h1 id="main-content" tabIndex={-1} className="section-title">
                Unable to reach the Node.js Profile API
              </h1>
              <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
              <button type="button" className="btn btn--primary" onClick={reload}>
                Retry connection
              </button>
            </div>
          </section>
        ) : (
          <>
            <section className="section" aria-label="Introduction and interactive shell">
              <div className="container hero-grid">
                <div className="hero-copy">
                  <div className="status-badge">
                    <span className="api-dot api-dot--live" aria-hidden="true" />
                    <span>{identity.availability?.label || 'Available'}</span>
                  </div>

                  <h1 id="main-content" tabIndex={-1} className="hero-title">
                    Hi, I&apos;m {identity.name}.
                  </h1>
                  <p className="hero-role">{identity.role}</p>
                  <p className="hero-headline">{identity.headline}</p>

                  <div className="hero-actions">
                    <a className="btn btn--primary" href="#projects">
                      <span>Explore Projects</span>
                      <ArrowDownRight size={16} aria-hidden="true" />
                    </a>
                    <button type="button" className="btn" onClick={focusTerminal}>
                      <Terminal size={15} aria-hidden="true" />
                      <span>Run Terminal (Ctrl/Cmd+K)</span>
                    </button>
                    <a className="btn" href="#api">
                      <Braces size={15} aria-hidden="true" />
                      <span>Inspect Node API</span>
                    </a>
                  </div>

                  <div className="hero-meta-row">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={14} aria-hidden="true" />
                      {identity.location}
                    </span>
                    <span>
                      Projects: {bundle.projects?.length || 0}
                    </span>
                    <span>
                      Runtime: {health?.nodeVersion || 'Node.js'} + React
                    </span>
                  </div>
                </div>

                <InteractiveTerminal
                  bundle={bundle}
                  inputRef={terminalInputRef}
                  onOpenProject={(slug) => setSelectedSlug(slug)}
                  onSetTheme={setColorScheme}
                  onPingHealth={pingHealth}
                />
              </div>
            </section>

            <AboutSection identity={identity} highlights={bundle.highlights} />

            <SkillsMatrix skills={bundle.skills} />

            <ProjectsSection
              initialProjects={bundle.projects}
              onInspectProject={(slug) => setSelectedSlug(slug)}
            />

            <ExperienceSection experience={bundle.experience} />

            <ApiExplorerSection identity={identity} />
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            {identity?.handle || 'geo'}@{identity?.promptHost || 'portfolio'} — React + Node.js ESM
          </span>
          <span>
            Edit <code>server/data/profile.json</code> to customize all profile data
          </span>
        </div>
      </footer>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedSlug(null)}
      />
    </div>
  );
}
