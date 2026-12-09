import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  FolderGit2,
  GitBranch,
  GitCommit,
  GitFork,
  Github,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { formatRelativeTime, getLanguageColor } from '../utils/formatters.js';
import { getAppGroup, getAppIcon } from '../utils/ui.js';
import { LivePreview } from './LivePreview.jsx';
import { Reveal } from './Reveal.jsx';

const CATEGORIES = ['All', 'AI & FinTech', 'Rust & Web', 'IoT & Automation'];
const INITIAL_REPO_LIMIT = 8;

function getEventIcon(type) {
  if (type === 'PushEvent') return GitCommit;
  if (type === 'CreateEvent') return GitBranch;
  if (type === 'WatchEvent') return Star;
  if (type === 'ForkEvent') return GitFork;
  return Activity;
}

export function AppsShowcase({
  repos,
  languages,
  activity,
  loading,
  syncing,
  notice,
  onSync,
  onSelectRepo,
}) {
  const [activeTab, setActiveTab] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState('All');
  const [sortBy, setSortBy] = useState('updated');
  const [showAllRepos, setShowAllRepos] = useState(false);

  const featuredApps = useMemo(
    () => repos.filter((r) => r.featured && !r.isProfileReadme),
    [repos],
  );

  const tabCounts = useMemo(() => {
    const counts = { All: featuredApps.length };
    for (const app of featuredApps) {
      const grp = getAppGroup(app.category);
      counts[grp] = (counts[grp] || 0) + 1;
    }
    return counts;
  }, [featuredApps]);

  const visibleFeatured = useMemo(() => {
    if (activeTab === 'All') return featuredApps;
    return featuredApps.filter((app) => getAppGroup(app.category) === activeTab);
  }, [featuredApps, activeTab]);

  const liveFeatured = useMemo(
    () => visibleFeatured.filter((app) => Boolean(app.liveUrl)),
    [visibleFeatured],
  );

  const standardFeatured = useMemo(
    () => visibleFeatured.filter((app) => !app.liveUrl),
    [visibleFeatured],
  );

  const filterLanguages = useMemo(() => ['All', ...languages.map((l) => l.name)], [languages]);

  useEffect(() => {
    if (selectedLang !== 'All' && !filterLanguages.includes(selectedLang)) {
      setSelectedLang('All');
    }
  }, [filterLanguages, selectedLang]);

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
    if (sortBy === 'stars') {
      return [...list].sort((a, b) => b.stars - a.stars || new Date(b.pushedAt) - new Date(a.pushedAt));
    }
    return [...list].sort((a, b) => new Date(b.pushedAt || 0) - new Date(a.pushedAt || 0));
  }, [repos, query, selectedLang, sortBy]);

  const displayedRepos = showAllRepos ? filteredRepos : filteredRepos.slice(0, INITIAL_REPO_LIMIT);

  return (
    <section id="apps" className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-index">03 / Projects</span>
            <h2 className="section-title">Selected Work &amp; Repositories</h2>
            <p className="section-subtitle">
              Production deployments with live previews alongside open-source repositories synced
              from <span className="mono">@{CV_DATA.githubUsername}</span>.
            </p>
          </div>

          <button type="button" className="btn btn-ghost btn-sm" onClick={onSync} disabled={syncing}>
            <RefreshCw size={13} className={syncing ? 'spin' : ''} />
            <span>{syncing ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>

        {notice && (
          <div className="notice" role="status">
            <AlertCircle size={16} />
            <span>{notice}</span>
          </div>
        )}

        <div className="tabs" role="tablist" aria-label="Filter featured projects">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeTab === cat}
              className={`tab ${activeTab === cat ? 'is-active' : ''}`}
              onClick={() => setActiveTab(cat)}
            >
              <span>{cat}</span>
              <span className="tab-count">{tabCounts[cat] || 0}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="apps-grid" style={{ marginTop: 24 }}>
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton-card" aria-hidden="true" />
            ))}
          </div>
        ) : visibleFeatured.length === 0 ? (
          <div className="apps-grid" style={{ marginTop: 24 }}>
            <div className="empty-state">
              <p>No featured projects in this category.</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveTab('All')}>
                Show all projects
              </button>
            </div>
          </div>
        ) : (
          <>
            {liveFeatured.length > 0 && (
              <div className="live-showcase-grid">
                {liveFeatured.map((app, idx) => (
                  <Reveal as="article" key={app.id} delay={idx * 50} className="live-app-card">
                    <div className="live-preview-trigger">
                      <LivePreview
                        url={app.liveUrl}
                        title={app.title}
                        accent={app.accent}
                        iconName={app.icon}
                        onInspect={() => onSelectRepo(app)}
                      />
                    </div>

                    <div className="live-app-content">
                      <div className="live-app-header">
                        <span className="chip chip-mono">{app.category}</span>
                        <span className="app-meta">
                          <span
                            className="lang-dot"
                            style={{ backgroundColor: getLanguageColor(app.language) }}
                          />
                          <span>{app.language || 'Project'}</span>
                          {app.pushedAt && <span>· {formatRelativeTime(app.pushedAt)}</span>}
                        </span>
                      </div>

                      <h3 className="live-app-title">{app.title}</h3>
                      <p className="app-desc">{app.summary || app.description}</p>

                      <div className="live-app-footer">
                        <div className="chip-row">
                          {(app.stack || []).slice(0, 4).map((tech) => (
                            <span key={tech} className="chip chip-mono">
                              {tech}
                            </span>
                          ))}
                        </div>

                        <div className="app-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onSelectRepo(app)}
                          >
                            Details
                          </button>
                          <a
                            href={app.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost btn-sm"
                            aria-label={`${app.title} repository`}
                          >
                            <Github size={13} />
                          </a>
                          <a
                            href={app.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-primary btn-sm"
                          >
                            Visit Live
                            <ArrowUpRight size={13} />
                          </a>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            )}

            {standardFeatured.length > 0 && (
              <div className="apps-grid">
                {standardFeatured.map((app, idx) => {
                  const Icon = getAppIcon(app.icon);
                  return (
                    <Reveal
                      as="article"
                      key={app.id}
                      delay={Math.min(idx, 5) * 35}
                      className="project-card"
                    >
                      <div>
                        <div className="project-card-top">
                          <span className="project-icon">
                            <Icon size={17} />
                          </span>
                          <span className="project-cat">{app.category}</span>
                        </div>

                        <h3 className="project-title">{app.title}</h3>
                        <p className="app-desc">{app.description}</p>
                        {app.highlights?.length > 0 && (
                          <div className="chip-row" style={{ marginTop: 12 }}>
                            {app.highlights.slice(0, 2).map((h) => (
                              <span key={h} className="chip">
                                {h}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="project-foot">
                        <span className="app-meta">
                          <span
                            className="lang-dot"
                            style={{ backgroundColor: getLanguageColor(app.language) }}
                          />
                          <span>{app.language || 'Project'}</span>
                          {app.pushedAt && <span>· {formatRelativeTime(app.pushedAt)}</span>}
                        </span>

                        <div className="app-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onSelectRepo(app)}
                          >
                            Details
                          </button>
                          <a
                            href={app.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost btn-sm"
                          >
                            <Github size={13} />
                            Repo
                          </a>
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </>
        )}

        <div className="explorer">
          <div className="explorer-panel">
            <div className="explorer-head">
              <h3>All Repositories ({filteredRepos.length})</h3>
              <p>Click any repository to inspect recent commits and README.</p>
            </div>

            <div className="toolbar">
              <div className="field-shell search-shell">
                <Search size={15} />
                <input
                  type="search"
                  placeholder="Filter by name, stack, or description…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search GitHub repositories"
                />
              </div>

              <div className="field-shell select-shell">
                <select
                  aria-label="Filter repositories by language"
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value)}
                >
                  {filterLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang === 'All' ? 'All languages' : lang}
                    </option>
                  ))}
                </select>
              </div>

              <div className="segmented" role="group" aria-label="Sort repositories">
                <button
                  type="button"
                  className={sortBy === 'updated' ? 'is-active' : ''}
                  onClick={() => setSortBy('updated')}
                >
                  Recent
                </button>
                <button
                  type="button"
                  className={sortBy === 'stars' ? 'is-active' : ''}
                  onClick={() => setSortBy('stars')}
                >
                  Stars
                </button>
                <button
                  type="button"
                  className={sortBy === 'name' ? 'is-active' : ''}
                  onClick={() => setSortBy('name')}
                >
                  A–Z
                </button>
              </div>
            </div>

            <div className="repo-table">
              {displayedRepos.length === 0 ? (
                <div className="empty-state" style={{ marginTop: 12 }}>
                  <p>No repositories matched your search or language filter.</p>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setQuery('');
                      setSelectedLang('All');
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                displayedRepos.map((repo) => (
                  <button
                    key={repo.id}
                    type="button"
                    className="repo-row"
                    onClick={() => onSelectRepo(repo)}
                  >
                    <div className="repo-row-main">
                      <div className="repo-row-title">
                        <FolderGit2 size={14} />
                        <span>{repo.name}</span>
                        {repo.liveUrl && <span className="live-tag">Live</span>}
                      </div>
                      <p className="repo-row-desc">{repo.description}</p>
                    </div>

                    <div className="repo-row-meta">
                      {repo.language && (
                        <span>
                          <span
                            className="lang-dot"
                            style={{ backgroundColor: getLanguageColor(repo.language) }}
                          />
                          {repo.language}
                        </span>
                      )}
                      <span>
                        <Star size={12} /> {repo.stars}
                      </span>
                      <span>
                        <GitFork size={12} /> {repo.forks}
                      </span>
                      {repo.pushedAt && <span>{formatRelativeTime(repo.pushedAt)}</span>}
                    </div>
                  </button>
                ))
              )}
            </div>

            {filteredRepos.length > INITIAL_REPO_LIMIT && (
              <div className="show-more">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowAllRepos((s) => !s)}
                >
                  {showAllRepos ? (
                    <>
                      <ChevronUp size={14} />
                      Show fewer
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} />
                      Show all {filteredRepos.length} repositories
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <aside className="activity-panel">
            <h3>
              <span className="live-dot" />
              <span>Recent Activity</span>
            </h3>
            <p>Latest public events on @{CV_DATA.githubUsername}.</p>

            <ul className="activity-list">
              {activity.length === 0 ? (
                <li className="muted-text" style={{ paddingTop: 10 }}>
                  No recent public events available right now.
                </li>
              ) : (
                activity.slice(0, 7).map((ev) => {
                  const EvIcon = getEventIcon(ev.type);
                  return (
                    <li key={ev.id} className="activity-item">
                      <span className="activity-icon">
                        <EvIcon size={13} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div className="activity-repo">{ev.repo}</div>
                        <div className="activity-summary">{ev.summary}</div>
                        <div className="activity-time">{formatRelativeTime(ev.createdAt)}</div>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
