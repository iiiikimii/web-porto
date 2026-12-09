import { ArrowRight, ArrowUpRight, Download, Github, Mail, RefreshCw } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { formatClockTime, getLanguageColor } from '../utils/formatters.js';
import { assetUrl, getAvatarSources, getInitials } from '../utils/ui.js';
import { Avatar } from './Avatar.jsx';
import { Reveal } from './Reveal.jsx';

export function HeroBento({
  profile,
  repos,
  languages,
  lastSyncedAt,
  syncing,
  onSync,
}) {
  const topLangs = languages.slice(0, 5);
  const langTotal = topLangs.reduce((s, l) => s + l.count, 0) || 1;
  const repoCount = profile?.publicRepos ?? (repos.length || 30);
  const featuredCount = repos.filter((r) => r.featured).length || 12;

  const metrics = [
    { value: `${repoCount}+`, label: 'GitHub repositories' },
    { value: `${featuredCount}`, label: 'Featured systems' },
    { value: '167', label: 'IDX stocks forecasted' },
    { value: '430+', label: 'Live IDR pairs in Rust' },
  ];

  return (
    <section id="top" className="hero">
      <div className="container">
        <div className="hero-top">
          <div>
            <div className="hero-identity">
              <div className="hero-avatar">
                <Avatar
                  sources={getAvatarSources(profile)}
                  alt={`${CV_DATA.fullName} profile photo`}
                  initials={getInitials(CV_DATA.shortName)}
                />
              </div>
              <div>
                <div className="hero-name">{CV_DATA.fullName}</div>
                <div className="hero-role">
                  Informatics @ {CV_DATA.university} · {CV_DATA.location}
                </div>
              </div>
            </div>

            <h1 className="hero-title">{CV_DATA.headline}</h1>
            <p className="hero-sub">{CV_DATA.subheadline}</p>

            <div className="hero-ctas">
              <a href="#apps" className="btn btn-primary">
                Explore projects
                <ArrowRight size={15} />
              </a>
              <a href={assetUrl(CV_DATA.cvFile)} className="btn btn-ghost" download>
                <Download size={15} />
                Download CV
              </a>
              <a
                href={CV_DATA.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost"
              >
                <Github size={15} />
                GitHub
                <ArrowUpRight size={14} />
              </a>
              <a href={`mailto:${CV_DATA.email}`} className="btn btn-ghost">
                <Mail size={15} />
                Email
              </a>
            </div>
          </div>

          <Reveal>
            <aside className="gh-summary" aria-label="GitHub profile summary">
              <div className="gh-summary-head">
                <a
                  href={profile?.htmlUrl || CV_DATA.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="gh-summary-handle"
                >
                  <Github size={15} />
                  <span>@{profile?.login || CV_DATA.githubUsername}</span>
                  <ArrowUpRight size={13} />
                </a>
                <span className="chip chip-mono">Rust + React</span>
              </div>

              <p className="gh-summary-bio">
                {profile?.bio ||
                  'Informatics student building FinTech AI, Rust serverless crypto terminals, full-stack platforms, and ESP32 IoT systems.'}
              </p>

              <div className="gh-kv">
                <div>
                  <strong>{repoCount}</strong>
                  <span>Repos</span>
                </div>
                <div>
                  <strong>{profile?.followers ?? '—'}</strong>
                  <span>Followers</span>
                </div>
                <div>
                  <strong>{profile?.following ?? '—'}</strong>
                  <span>Following</span>
                </div>
              </div>

              <div className="lang-block">
                <div className="lang-bar" role="img" aria-label="Language distribution">
                  {topLangs.map((lang) => (
                    <span
                      key={lang.name}
                      style={{
                        width: `${(lang.count / langTotal) * 100}%`,
                        backgroundColor: getLanguageColor(lang.name),
                      }}
                      title={`${lang.name}: ${lang.percentage}%`}
                    />
                  ))}
                </div>
                <div className="lang-legend">
                  {topLangs.map((lang) => (
                    <span key={lang.name}>
                      <span
                        className="lang-dot"
                        style={{ backgroundColor: getLanguageColor(lang.name) }}
                      />
                      {lang.name} {lang.percentage}%
                    </span>
                  ))}
                </div>
              </div>

              <div className="sync-row">
                <span>Synced {formatClockTime(lastSyncedAt)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onSync}
                  disabled={syncing}
                >
                  <RefreshCw size={12} className={syncing ? 'spin' : ''} />
                  {syncing ? 'Syncing…' : 'Sync'}
                </button>
              </div>
            </aside>
          </Reveal>
        </div>

        <dl className="metrics-strip">
          {metrics.map((m) => (
            <div key={m.label} className="metric-cell">
              <dd>
                <strong>{m.value}</strong>
              </dd>
              <dt>
                <span>{m.label}</span>
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
