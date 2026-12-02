import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Download,
  Github,
  GraduationCap,
  Mail,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { formatClockTime, getLanguageColor } from '../utils/formatters.js';
import { assetUrl, getAvatarSources, getInitials } from '../utils/ui.js';
import { Avatar } from './Avatar.jsx';
import { Reveal } from './Reveal.jsx';

function ProfileCard({ profile, repos, languages, lastSyncedAt, syncing, onSync }) {
  const topLangs = languages.slice(0, 5);
  const langTotal = topLangs.reduce((s, l) => s + l.count, 0) || 1;
  const repoCount = profile?.publicRepos ?? (repos.length || '—');
  const name = profile?.name || CV_DATA.shortName;

  return (
    <aside className="card profile-card glow-border" aria-label="GitHub profile">
      <div className="profile-top">
        <div className="avatar-ring">
          <Avatar
            sources={getAvatarSources(profile)}
            alt={`${CV_DATA.fullName} profile photo`}
            initials={getInitials(CV_DATA.shortName)}
          />
          <span className="avatar-status" title="Active on GitHub">
            <span className="pulse-dot" />
          </span>
        </div>
        <div style={{ minWidth: 0 }}>
          <h2 className="profile-name">{name}</h2>
          <a
            href={profile?.htmlUrl || CV_DATA.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="profile-handle"
          >
            @{profile?.login || CV_DATA.githubUsername}
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      <p className="profile-bio">
        {profile?.bio ||
          'Informatics student building software, automation systems, and AI-powered applications.'}
      </p>

      <ul className="profile-meta">
        <li>
          <GraduationCap size={16} />
          {CV_DATA.university} · S1 Informatics
        </li>
        <li>
          <MapPin size={16} />
          {CV_DATA.location}, Indonesia
        </li>
        <li>
          <BadgeCheck size={16} />
          Full-Stack · IoT · AI · Project Management
        </li>
      </ul>

      <div className="profile-stats">
        <div>
          <strong>{repoCount}</strong>
          <span>Repositories</span>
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
        <div className="lang-label">
          <span>Language mix</span>
          <span>{topLangs.length ? `${topLangs.length} langs` : '…'}</span>
        </div>
        <div className="lang-bar" role="img" aria-label="Repository language distribution">
          {topLangs.length > 0 ? (
            topLangs.map((lang) => (
              <span
                key={lang.name}
                style={{
                  width: `${(lang.count / langTotal) * 100}%`,
                  backgroundColor: getLanguageColor(lang.name),
                }}
                title={`${lang.name}: ${lang.percentage}%`}
              />
            ))
          ) : (
            <span className="skeleton" style={{ width: '100%' }} />
          )}
        </div>
        <div className="lang-legend">
          {topLangs.map((lang) => (
            <span key={lang.name}>
              <span className="lang-dot" style={{ backgroundColor: getLanguageColor(lang.name) }} />
              {lang.name} <span style={{ color: 'var(--text-subtle)' }}>{lang.percentage}%</span>
            </span>
          ))}
        </div>
      </div>

      <div className="sync-row">
        <span>Synced · {formatClockTime(lastSyncedAt)}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSync} disabled={syncing}>
          <RefreshCw size={13} className={syncing ? 'spin' : ''} />
          {syncing ? 'Syncing…' : 'Sync now'}
        </button>
      </div>
    </aside>
  );
}

export function HeroBento(props) {
  const { profile, repos } = props;
  const featuredCount = repos.filter((r) => r.featured).length || 9;
  const stats = [
    { value: profile?.publicRepos ?? (repos.length || '30'), label: 'Public repositories' },
    { value: featuredCount, label: 'Featured applications' },
    { value: CV_DATA.experiences.length, label: 'Roles & key projects' },
    { value: '7th', label: 'Semester, Informatics' },
  ];

  return (
    <section id="top" className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <Reveal>
            <span className="hero-badge">
              <span className="pulse-dot" />
              {CV_DATA.availability}
            </span>
          </Reveal>

          <Reveal delay={80}>
            <p className="hero-greeting">{CV_DATA.greeting}</p>
            <h1 className="hero-title">
              {CV_DATA.headlineLead} <span className="gradient-text">{CV_DATA.headlineAccent}</span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="hero-sub">{CV_DATA.subheadline}</p>
          </Reveal>

          <Reveal delay={240}>
            <div className="hero-ctas">
              <a href="#apps" className="btn btn-primary">
                Explore projects
                <ArrowRight size={17} />
              </a>
              <a href={assetUrl(CV_DATA.cvFile)} className="btn btn-ghost" download>
                <Download size={17} />
                Download CV
              </a>
              <a
                href={CV_DATA.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="icon-btn"
                style={{ width: 48, height: 48, borderRadius: 14 }}
                aria-label="GitHub profile"
                title="GitHub"
              >
                <Github size={19} />
              </a>
              <a
                href={`mailto:${CV_DATA.email}`}
                className="icon-btn"
                style={{ width: 48, height: 48, borderRadius: 14 }}
                aria-label="Send email"
                title="Email"
              >
                <Mail size={19} />
              </a>
            </div>
          </Reveal>

          <Reveal delay={320}>
            <dl className="hero-stats">
              {stats.map((s) => (
                <div key={s.label} className="hero-stat">
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={200} className="hero-side">
          <ProfileCard {...props} />
        </Reveal>
      </div>
    </section>
  );
}
