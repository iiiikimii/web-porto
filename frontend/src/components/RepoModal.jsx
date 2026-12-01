import { useEffect, useState } from 'react';
import { ExternalLink, GitCommit, Github, Star, X } from 'lucide-react';
import { formatRelativeTime, getLanguageColor } from '../utils/formatters.js';

export function RepoModal({ repo, fetchRepoDetail, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  useEffect(() => {
    setDetail(null);
    setDetailError(null);
    if (!repo) return;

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

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${view.title} details`}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              {view.category}
            </span>
            <h3 style={{ fontSize: '1.5rem' }}>{view.title}</h3>
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                marginTop: 4,
              }}
            >
              {view.fullName}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <p style={{ color: 'var(--text-muted)', marginTop: 14 }}>
          {view.summary || view.description}
        </p>

        <div className="tag-list" style={{ marginTop: 14 }}>
          {view.language && (
            <span className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span
                className="lang-dot"
                style={{ backgroundColor: getLanguageColor(view.language) }}
              />
              {view.language}
            </span>
          )}
          <span className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Star size={12} /> {view.stars} stars
          </span>
          <span className="tag">Updated {formatRelativeTime(view.pushedAt)}</span>
          {view.stack?.map((s) => (
            <span key={s} className="tag">
              {s}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          <a href={view.htmlUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
            <Github size={16} />
            <span>Open Repository</span>
          </a>
          {view.liveUrl && (
            <a href={view.liveUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
              <span>Open Live App</span>
              <ExternalLink size={15} />
            </a>
          )}
          {view.altLiveUrl && (
            <a href={view.altLiveUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
              <span>Mirror Deployment</span>
              <ExternalLink size={15} />
            </a>
          )}
        </div>

        <div style={{ marginTop: 22 }}>
          <h4 style={{ fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: 7 }}>
            <GitCommit size={16} />
            <span>Recent Commits</span>
          </h4>
          {loading && !detail ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 8 }}>
              Fetching latest commit history…
            </p>
          ) : detailError ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 8 }}>
              {detailError}
            </p>
          ) : view.commits?.length > 0 ? (
            <ul className="commit-list">
              {view.commits.map((c) => (
                <li key={c.sha} className="commit-item">
                  <span>{c.message}</span>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      flexShrink: 0,
                    }}
                  >
                    {c.sha} · {formatRelativeTime(c.date)}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 8 }}>
              No commit metadata available.
            </p>
          )}
        </div>

        {view.readmeExcerpt && (
          <div style={{ marginTop: 20 }}>
            <h4 style={{ fontSize: '0.98rem' }}>README Preview</h4>
            <pre className="readme-box">{view.readmeExcerpt}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
