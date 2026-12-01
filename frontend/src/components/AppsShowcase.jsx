import { useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CalendarCheck,
  Cpu,
  ExternalLink,
  FolderGit2,
  Gamepad2,
  GitBranch,
  GitFork,
  Github,
  Kanban,
  Receipt,
  RefreshCw,
  ScanLine,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { formatRelativeTime, getLanguageColor } from '../utils/formatters.js';

const APP_ICONS = {
  'trending-up': TrendingUp,
  cpu: Cpu,
  bot: Bot,
  'gamepad-2': Gamepad2,
  receipt: Receipt,
  'calendar-check': CalendarCheck,
  'git-branch': GitBranch,
  kanban: Kanban,
  'scan-line': ScanLine,
  'folder-git-2': FolderGit2,
};

export function AppsShowcase({
  repos,
  languages,
  activity,
  loading,
  syncing,
  error,
  onSync,
  onSelectRepo,
}) {
  const [query, setQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState('All');
  const [sortBy, setSortBy] = useState('updated');

  const featuredApps = useMemo(
    () => repos.filter((r) => r.featured && !r.isProfileReadme),
    [repos],
  );

  const filterLanguages = useMemo(() => ['All', ...languages.map((l) => l.name)], [languages]);

  const filteredRepos = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = repos.filter((r) => {
      if (r.isProfileReadme) return false;
      if (selectedLang !== 'All' && r.language !== selectedLang) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.language || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));
  }, [repos, query, selectedLang, sortBy]);

  return (
    <section id="apps" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} />
              <span>Applications &amp; Live GitHub Showcase</span>
            </span>
            <h2 className="section-title">Developed Applications</h2>
            <p className="section-subtitle">
              Featured builds from my CV alongside every public repository synced in real time
              from <span style={{ fontFamily: 'var(--font-mono)' }}>@iiiikimii</span>. Click any
              card to inspect commits and details.
            </p>
          </div>

          <button type="button" className="btn btn-secondary" onClick={onSync} disabled={syncing}>
            <RefreshCw size={15} className={syncing ? 'spin' : ''} />
            <span>{syncing ? 'Syncing GitHub…' : 'Refresh GitHub'}</span>
          </button>
        </div>

        {error && (
          <div className="form-feedback err" style={{ marginBottom: 20 }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="featured-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card app-card" style={{ minHeight: 220, opacity: 0.6 }}>
                Loading application from GitHub…
              </div>
            ))}
          </div>
        ) : (
          <div className="featured-grid">
            {featuredApps.map((app) => {
              const Icon = APP_ICONS[app.icon] || FolderGit2;
              return (
                <article
                  key={app.id}
                  className="card app-card"
                  style={{ '--p-accent': app.accent }}
                >
                  <div>
                    <div className="app-card-head">
                      <div className="app-icon-box">
                        <Icon size={20} />
                      </div>
                      <span className="app-category">{app.category}</span>
                    </div>

                    <h3 className="app-title">{app.title}</h3>
                    <p className="app-desc">{app.description}</p>

                    {app.highlights?.length > 0 && (
                      <div className="app-highlights">
                        {app.highlights.map((h) => (
                          <span key={h} className="highlight-pill">
                            {h}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="app-card-footer">
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        color: 'var(--text-muted)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.75rem',
                      }}
                    >
                      <span
                        className="lang-dot"
                        style={{ backgroundColor: getLanguageColor(app.language) }}
                      />
                      <span>{app.language || 'Project'}</span>
                      <span>· {formatRelativeTime(app.pushedAt)}</span>
                    </span>

                    <div className="card-actions">
                      <button
                        type="button"
                        className="mini-link"
                        onClick={() => onSelectRepo(app)}
                      >
                        Details
                      </button>
                      {app.liveUrl ? (
                        <a
                          href={app.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mini-link primary"
                        >
                          <span>Live</span>
                          <ExternalLink size={12} />
                        </a>
                      ) : (
                        <a
                          href={app.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mini-link"
                        >
                          <Github size={12} />
                          <span>Repo</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="explorer-layout">
          <div className="card explorer-panel">
            <div className="section-header" style={{ marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: '1.2rem' }}>All GitHub Repositories ({filteredRepos.length})</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                  Updated automatically via Server-Sent Events &amp; GitHub Webhooks.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`filter-pill ${sortBy === 'updated' ? 'active' : ''}`}
                  onClick={() => setSortBy('updated')}
                >
                  Recent Push
                </button>
                <button
                  type="button"
                  className={`filter-pill ${sortBy === 'name' ? 'active' : ''}`}
                  onClick={() => setSortBy('name')}
                >
                  A–Z
                </button>
              </div>
            </div>

            <div className="explorer-controls">
              <div className="search-box">
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="search"
                  placeholder="Search repositories by name, stack, or description…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search GitHub repositories"
                />
              </div>
            </div>

            <div className="filter-pills">
              {filterLanguages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`filter-pill ${selectedLang === lang ? 'active' : ''}`}
                  onClick={() => setSelectedLang(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>

            <div className="repo-list">
              {filteredRepos.length === 0 ? (
                <div
                  className="repo-row"
                  style={{ gridColumn: '1 / -1', alignItems: 'flex-start' }}
                >
                  <p className="repo-row-desc">
                    No repositories matched your current search or language filter.
                  </p>
                  <button
                    type="button"
                    className="mini-link"
                    onClick={() => {
                      setQuery('');
                      setSelectedLang('All');
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                filteredRepos.map((repo) => (
                  <button
                    key={repo.id}
                    type="button"
                    className="repo-row"
                    onClick={() => onSelectRepo(repo)}
                  >
                    <div>
                      <div className="repo-row-top">
                        <span className="repo-name">{repo.name}</span>
                        {repo.liveUrl && (
                          <span
                            className="tag"
                            style={{ color: '#22c55e', borderColor: 'rgba(34,197,94,0.35)' }}
                          >
                            Live
                          </span>
                        )}
                      </div>
                      <p className="repo-row-desc">{repo.description}</p>
                    </div>

                    <div className="repo-row-meta">
                      {repo.language && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <span
                            className="lang-dot"
                            style={{ backgroundColor: getLanguageColor(repo.language) }}
                          />
                          {repo.language}
                        </span>
                      )}
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Star size={12} /> {repo.stars}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <GitFork size={12} /> {repo.forks}
                      </span>
                      <span>{formatRelativeTime(repo.pushedAt)}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <aside className="card activity-panel">
            <h3
              style={{
                fontSize: '1.15rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Activity size={18} color="#22c55e" />
              <span>Real-Time GitHub Feed</span>
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: 4 }}>
              Recent public pushes and repository events on @{activity[0]?.fullRepo?.split('/')[0] || 'iiiikimii'}.
            </p>

            <ul className="activity-list">
              {activity.length === 0 ? (
                <li className="activity-item">No recent public events returned by GitHub yet.</li>
              ) : (
                activity.slice(0, 8).map((ev) => (
                  <li key={ev.id} className="activity-item">
                    <div className="activity-repo">{ev.repo}</div>
                    <div className="activity-summary">{ev.summary}</div>
                    <div className="activity-time">{formatRelativeTime(ev.createdAt)}</div>
                  </li>
                ))
              )}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
