import {
  ArrowUpRight,
  Award,
  Briefcase,
  Download,
  GraduationCap,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { assetUrl } from '../utils/ui.js';
import { Reveal } from './Reveal.jsx';

export function AboutTimeline({ onSelectRepoName }) {
  return (
    <>
      <section id="about" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">
                <User size={14} />
                <span>About</span>
              </span>
              <h2 className="section-title">Engineering &amp; Product Mindset</h2>
              <p className="section-subtitle">
                Combining Informatics fundamentals at Gunadarma University with practical
                delivery across IoT hardware, full-stack web apps, and deep learning.
              </p>
            </div>
          </div>

          <div className="bento">
            <Reveal className="card card-pad bento-story glow-border">
              <div className="card-title">
                <span className="icon-chip">
                  <Sparkles size={18} />
                </span>
                <h3>Background</h3>
              </div>
              <div className="story">
                {CV_DATA.aboutParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </Reveal>

            <Reveal delay={80} className="card card-pad bento-edu glow-border">
              <div className="card-title">
                <span className="icon-chip" style={{ '--accent': '#22d3ee' }}>
                  <GraduationCap size={18} />
                </span>
                <h3>Education</h3>
              </div>
              {CV_DATA.education.map((edu) => (
                <div key={edu.institution}>
                  <span className="edu-period">
                    {edu.period} · {edu.location}
                  </span>
                  <h4 className="edu-name">{edu.institution}</h4>
                  <p className="edu-degree">{edu.degree}</p>
                  <p className="edu-focus">{edu.focus}</p>
                </div>
              ))}
            </Reveal>

            <Reveal delay={140} className="card card-pad bento-highlights glow-border">
              <div className="card-title">
                <span className="icon-chip" style={{ '--accent': '#22c55e' }}>
                  <Award size={18} />
                </span>
                <h3>Key Impact</h3>
              </div>
              <ul className="highlight-list">
                {CV_DATA.highlights.map((item) => (
                  <li key={item.label} className="highlight-item">
                    <strong className="gradient-text">{item.value}</strong>
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={180} className="card card-pad bento-facts">
              <div className="facts-row">
                <div className="chip-row">
                  <span className="chip">
                    <MapPin size={14} />
                    {CV_DATA.location}
                  </span>
                  <span className="chip">
                    <GraduationCap size={14} />
                    {CV_DATA.university}
                  </span>
                  <span className="chip">
                    <Briefcase size={14} />
                    Project Management &amp; Full-Stack
                  </span>
                </div>
                <a href={assetUrl(CV_DATA.cvFile)} className="btn btn-ghost btn-sm" download>
                  <Download size={14} />
                  Download Full CV (PDF)
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="experience" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">
                <Briefcase size={14} />
                <span>Experience</span>
              </span>
              <h2 className="section-title">Work &amp; Project Timeline</h2>
              <p className="section-subtitle">
                From leading school partner software systems as Project Manager to shipping
                ESP32 IoT pipelines, automation tooling, and neural forecasting dashboards.
              </p>
            </div>
          </div>

          <div className="inst-grid" style={{ marginBottom: 32 }}>
            {CV_DATA.institutionalProjects.map((proj, idx) => (
              <Reveal
                as="article"
                key={proj.repo}
                delay={idx * 70}
                className="card card-pad glow-border"
                style={{ '--accent': proj.accent }}
              >
                <div className="tl-head">
                  <span className="role-badge">{proj.role}</span>
                  <span className="chip chip-mono">Private Partner</span>
                </div>
                <h3 className="tl-title" style={{ marginTop: 14 }}>{proj.title}</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-subtle)', marginTop: 4 }}>
                  {proj.org} · <span className="mono">{proj.repo}</span>
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 12 }}>
                  {proj.description}
                </p>
                <div className="chip-row" style={{ marginTop: 16 }}>
                  {proj.stack.map((tech) => (
                    <span key={tech} className="chip chip-mono">
                      {tech}
                    </span>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>

          <ul className="timeline">
            {CV_DATA.experiences.map((exp, idx) => (
              <Reveal
                as="li"
                key={`${exp.title}-${exp.period}`}
                delay={idx * 60}
                className="tl-item"
                style={{ '--accent': exp.accent }}
              >
                <div className="tl-meta">
                  <div className="tl-period">{exp.period}</div>
                  <div className="tl-org">{exp.organization}</div>
                </div>

                <article className="card tl-card glow-border">
                  <div className="tl-head">
                    <span className="role-badge">{exp.role}</span>
                  </div>
                  <h3 className="tl-title">{exp.title}</h3>
                  <ul className="tl-bullets">
                    {exp.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <div className="tl-foot">
                    <div className="chip-row">
                      {exp.tags.map((tag) => (
                        <span key={tag} className="chip chip-mono">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 14 }}>
                      {exp.repoName && onSelectRepoName && (
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => onSelectRepoName(exp.repoName)}
                        >
                          Inspect repo
                          <ArrowUpRight size={14} />
                        </button>
                      )}
                      {exp.liveUrl && (
                        <a
                          href={exp.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-link"
                        >
                          Live app
                          <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
