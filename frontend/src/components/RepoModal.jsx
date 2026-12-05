import { useEffect, useState } from 'react';
import { ExternalLink, GitCommit, Github, Star, X } from 'lucide-react';
import { useLockBody } from '../hooks/useUi.js';
import { formatRelativeTime, getLanguageColor } from '../utils/formatters.js';
import { getAppIcon } from '../utils/ui.js';
import { LivePreview } from './LivePreview.jsx';

export function RepoModal({ repo, fetchRepoDetail, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  useLockBody(Boolean(repo));

  useEffect(() => {
    setDetail(null);
    setDetailError(null);
    if (!repo) return undefined;

    let active = true;
    setLoading(true);
    fetchRepoDetail(repo.name)
      .then((d) => {
        if (active) setDetail(d);
      })
      .catch((err) => {
        if (active) setDetailError(err.message || 'Unable to load latest commit history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [repo, fetchRepoDetail, onClose]);

  if (!repo) return null;
  const view = detail || repo;
  const Icon = getAppIcon(view.icon);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${view.title} details`}
      onClick={onClose}
    >
      <div
        className="modal"
        style={{ '--accent': view.accent || '#8b5cf6' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-cover">
          <div className="modal-title-row">
            <div className="app-cover-icon">
              <Icon size={24} />
            </div>
            <div>
              <span className="cover-chip" style={{ marginBottom: 8 }}>
                {view.category}
              </span>
              <h3>{view.title}</h3>
              <p className="modal-sub">{view.fullName}</p>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {view.liveUrl && (
            <div style={{ marginBottom: 20 }}>
              <LivePreview
                url={view.liveUrl}
                title={view.title}
                accent={view.accent || '#8b5cf6'}
                iconName={view.icon}
                compact
              />
            </div>
          )}

          <p>{view.summary || view.description}</p>

          <div className="modal-stats">
            <div className="modal-stat">
              <span>Language</span>
              <strong>
                {view.language ? (
                  <>
                    <span
                      className="lang-dot"
                      style={{ backgroundColor: getLanguageColor(view.language) }}
                    />
                    {view.language}
                  </>
                ) : (
                  'Multi-stack'
                )}
              </strong>
            </div>
            <div className="modal-stat">
              <span>Stars</span>
              <strong>
                <Star size={14} /> {view.stars ?? 0}
              </strong>
            </div>
            <div className="modal-stat">
              <span>Forks</span>
              <strong>{view.forks ?? 0}</strong>
            </div>
            <div className="modal-stat">
              <span>Last push</span>
              <strong>{formatRelativeTime(view.pushedAt)}</strong>
            </div>
          </div>

          {view.stack?.length > 0 && (
            <div className="chip-row" style={{ marginTop: 18 }}>
              {view.stack.map((s) => (
                <span key={s} className="chip chip-mono">
                  {s}
                </span>
              ))}
            </div>
          )}

          <div className="modal-actions">
            <a href={view.htmlUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
              <Github size={16} />
              Open Repository
            </a>
            {view.liveUrl && (
              <a href={view.liveUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                Open Live App
                <ExternalLink size={15} />
              </a>
            )}
            {view.altLiveUrl && (
              <a href={view.altLiveUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
                Mirror Deployment
                <ExternalLink size={15} />
              </a>
            )}
          </div>

          <div className="modal-section">
            <h4>
              <GitCommit size={16} />
              Recent Commits
            </h4>
            {loading && !detail ? (
              <p className="muted-text">Fetching latest commit history…</p>
            ) : detailError ? (
              <p className="muted-text">{detailError}</p>
            ) : view.commits?.length > 0 ? (
              <ul className="commit-list">
                {view.commits.map((c) => (
                  <li key={c.sha} className="commit-item">
                    <span className="commit-msg">{c.message}</span>
                    <a href={c.url} target="_blank" rel="noreferrer" className="commit-sha">
                      {c.sha} · {formatRelativeTime(c.date)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-text">No commit metadata available.</p>
            )}
          </div>

          {view.readmeExcerpt && (
            <div className="modal-section">
              <h4>README Preview</h4>
              <pre className="readme-box">{view.readmeExcerpt}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
