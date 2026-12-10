import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, FolderGit2, X } from 'lucide-react';

export function ProjectModal({ project, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [copiedCurl, setCopiedCurl] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (project && !dialog.open) {
      dialog.showModal();
    } else if (!project && dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [project]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleClose = () => {
      dialog.returnValue = '';
      setCopiedCurl(false);
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without <dialog closedby="any">
    let removeFallback = null;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };

      let pressedOutside = false;
      const onPointerDown = (event) => {
        pressedOutside = isOutside(event);
      };
      const onPointerUp = (event) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
      };

      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      removeFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (removeFallback) removeFallback();
    };
  }, [onClose]);

  const curlSnippet = project
    ? `curl -s http://localhost:3001/api/projects/${project.slug}`
    : '';

  const copyCurl = async () => {
    if (!curlSnippet || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(curlSnippet);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      // Ignore clipboard denials in restricted contexts.
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="project-dialog"
      closedby="any"
      aria-labelledby={titleId}
    >
      {project && (
        <div className="dialog-inner">
          <div className="dialog-header">
            <div>
              <p className="section-kicker" style={{ marginBottom: '0.2rem' }}>
                {project.category} · {project.year} · {project.status}
              </p>
              <h1 id={titleId} className="dialog-title">
                {project.title}
              </h1>
              <p style={{ margin: '0.3rem 0 0', color: 'var(--accent-cyan)' }}>
                {project.tagline}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--sm"
              autofocus
              aria-label="Close project details"
              onClick={() => dialogRef.current?.close()}
            >
              <X size={16} aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>

          <div className="dialog-body">
            <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
              {project.summary}
            </p>

            {project.metrics?.length > 0 && (
              <div className="dialog-metrics">
                {project.metrics.map((metric) => (
                  <div key={metric.label} className="metric-box">
                    <span className="metric-box__label">{metric.label}</span>
                    <span className="metric-box__value">{metric.value}</span>
                  </div>
                ))}
              </div>
            )}

            <h2 className="mono" style={{ fontSize: '0.95rem', marginBottom: '0.6rem' }}>
              Architecture &amp; Implementation Notes
            </h2>
            <ul style={{ paddingInlineStart: '1.25rem', color: 'var(--text-secondary)' }}>
              {(project.architecture || []).map((point, idx) => (
                <li key={idx} style={{ marginBlockEnd: '0.45rem' }}>
                  {point}
                </li>
              ))}
            </ul>

            <h2 className="mono" style={{ fontSize: '0.95rem', marginBlock: '1.1rem 0.5rem' }}>
              API Endpoint
            </h2>
            <div className="code-panel">
              <div className="code-panel__bar">
                <span>GET /api/projects/{project.slug}</span>
                <button type="button" className="quick-cmd" onClick={copyCurl}>
                  {copiedCurl ? (
                    <>
                      <Check size={12} aria-hidden="true" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={12} aria-hidden="true" /> Copy curl
                    </>
                  )}
                </button>
              </div>
              <pre className="code-panel__pre">
                <code>{curlSnippet}</code>
              </pre>
            </div>
          </div>

          <div className="dialog-footer">
            <ul className="tag-list" aria-label="Technologies used">
              {(project.stack || []).map((tech) => (
                <li key={tech} className="tag-chip">
                  {tech}
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {project.repoUrl && (
                <a
                  className="btn btn--sm"
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FolderGit2 size={14} aria-hidden="true" />
                  <span>Repository</span>
                </a>
              )}
              {project.liveUrl && (
                <a
                  className="btn btn--primary btn--sm"
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  <span>Live Preview</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
