import {
  ArrowUpRight,
  FolderGit2,
  Github,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { formatClockTime, getLanguageColor } from '../utils/formatters.js';

const FACT_ICONS = {
  'graduation-cap': GraduationCap,
  'map-pin': MapPin,
  layers: Layers,
};

export function HeroBento({
  profile,
  repos,
  languages,
  lastSyncedAt,
  syncing,
  onSync,
}) {
  const repoCount = profile?.publicRepos ?? (repos.length || 30);
  const featuredCount = repos.filter((r) => r.featured).length || 9;
  const topLangs = languages.slice(0, 5);

  return (
    <section id="top" className="hero-section">
      <div className="container hero-bento">
        <article className="card hero-main">
          <div>
            <div className="hero-name-row">
              <span className="status-chip">
                <span className="live-dot" />
                <span>{CV_DATA.fullName}</span>
              </span>
            </div>

            <h1 className="hero-title">{CV_DATA.headline}</h1>
            <p className="hero-lead">{CV_DATA.subheadline}</p>

            <div className="fact-pills">
              {CV_DATA.facts.map((fact) => {
                const Icon = FACT_ICONS[fact.icon] || Layers;
                return (
                  <span key={fact.label} className="fact-pill">
                    <Icon size={15} />
                    <span>{fact.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="hero-cta-row">
            <a href="#apps" className="btn btn-primary">
              <FolderGit2 size={17} />
              <span>Explore Applications</span>
            </a>
            <a
              href={CV_DATA.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              <Github size={17} />
              <span>GitHub (@{CV_DATA.githubUsername})</span>
              <ArrowUpRight size={15} />
            </a>
            <a href="#contact" className="btn btn-secondary">
              <Mail size={17} />
              <span>Get in Touch</span>
            </a>
          </div>
        </article>

        <aside className="card github-card" aria-label="Live GitHub profile card">
          <div>
            <div className="gh-profile-top">
              <div className="gh-avatar-wrap">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.name || CV_DATA.shortName} />
                ) : (
                  <Github size={28} />
                )}
              </div>
              <div>
                <h2>{profile?.name || CV_DATA.shortName}</h2>
                <a
                  href={profile?.htmlUrl || CV_DATA.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="gh-handle"
                >
                  github.com/{profile?.login || CV_DATA.githubUsername} ↗
                </a>
              </div>
            </div>

            <p className="gh-bio" style={{ marginTop: 14 }}>
              {profile?.bio ||
                'Informatics student interested in building software, automation systems, and AI-powered applications.'}
            </p>
          </div>

          <div className="gh-stats-grid">
            <div className="gh-stat-box">
              <span className="gh-stat-value">{repoCount}</span>
              <span className="gh-stat-label">Public Repos</span>
            </div>
            <div className="gh-stat-box">
              <span className="gh-stat-value">{featuredCount}</span>
              <span className="gh-stat-label">Featured Apps</span>
            </div>
            <div className="gh-stat-box">
              <span className="gh-stat-value">{profile?.followers ?? '—'}</span>
              <span className="gh-stat-label">Followers</span>
            </div>
          </div>

          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              Live Language Mix
            </div>
            <div className="lang-bar" role="img" aria-label="GitHub repository language distribution">
              {topLangs.length > 0 ? (
                topLangs.map((lang) => (
                  <div
                    key={lang.name}
                    style={{
                      width: `${Math.max(lang.percentage, 4)}%`,
                      backgroundColor: getLanguageColor(lang.name),
                    }}
                    title={`${lang.name}: ${lang.percentage}%`}
                  />
                ))
              ) : (
                <div style={{ width: '100%', backgroundColor: 'var(--border)' }} />
              )}
            </div>
            <div className="lang-legend">
              {topLangs.map((lang) => (
                <span key={lang.name} className="lang-legend-item">
                  <span
                    className="lang-dot"
                    style={{ backgroundColor: getLanguageColor(lang.name) }}
                  />
                  <span>
                    {lang.name} ({lang.percentage}%)
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="sync-footer">
            <span>Synced {formatClockTime(lastSyncedAt)}</span>
            <button type="button" className="sync-btn" onClick={onSync} disabled={syncing}>
              <RefreshCw size={13} className={syncing ? 'spin' : ''} />
              <span>{syncing ? 'Syncing…' : 'Sync Now'}</span>
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
