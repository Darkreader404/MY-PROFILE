import { Monitor, Moon, Sun, Terminal } from 'lucide-react';

const NAV_ITEMS = [
  { href: '#about', label: '~/about' },
  { href: '#skills', label: '~/stack' },
  { href: '#projects', label: '~/projects' },
  { href: '#experience', label: '~/experience' },
  { href: '#api', label: '~/api' },
];

const THEME_OPTIONS = [
  { id: 'system', label: 'Auto', title: 'Follow system color scheme', Icon: Monitor },
  { id: 'dark', label: 'Dark', title: 'Use dark theme', Icon: Moon },
  { id: 'light', label: 'Light', title: 'Use light theme', Icon: Sun },
];

export function HeaderNav({
  identity,
  health,
  loading,
  preference,
  systemScheme,
  onSelectTheme,
  onFocusTerminal,
}) {
  const handle = identity?.handle || 'geo';
  const host = identity?.promptHost || 'portfolio';
  const apiStatus = health?.ok ? 'live' : loading ? 'connecting' : 'offline';
  const apiLabel = health?.ok ? `Node ${health.nodeVersion}` : loading ? 'Connecting…' : 'API offline';

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div className="container header-inner">
        <a href="#top" className="brand-prompt" aria-label={`${handle} at ${host} home`}>
          <span className="brand-prompt__user">{handle}@{host}</span>
          <span aria-hidden="true">:</span>
          <span className="brand-prompt__path">~</span>
          <span aria-hidden="true">$</span>
        </a>

        <nav className="primary-nav" aria-label="Primary">
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a className="nav-link" href={item.href}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <div className="api-pill" title="Node.js Express backend status">
            <span
              className={`api-dot api-dot--${apiStatus}`}
              aria-hidden="true"
            />
            <span>{apiLabel}</span>
          </div>

          <button
            type="button"
            className="btn btn--sm"
            onClick={onFocusTerminal}
            aria-label="Focus interactive terminal prompt"
          >
            <Terminal size={14} aria-hidden="true" />
            <span>Shell</span>
          </button>

          <div className="theme-switch" role="group" aria-label="Color theme">
            {THEME_OPTIONS.map(({ id, label, title, Icon }) => {
              const effectiveTitle =
                id === 'system' ? `${title} (currently ${systemScheme})` : title;
              return (
                <button
                  key={id}
                  type="button"
                  className="theme-btn"
                  aria-pressed={preference === id}
                  aria-label={effectiveTitle}
                  onClick={() => onSelectTheme(id)}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
