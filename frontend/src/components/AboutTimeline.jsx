import { ArrowUpRight, Download } from 'lucide-react';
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
              <span className="section-index">01 / About</span>
              <h2 className="section-title">Background &amp; Education</h2>
            </div>
            <a href={assetUrl(CV_DATA.cvFile)} className="btn btn-ghost btn-sm" download>
              <Download size={14} />
              Download CV (PDF)
            </a>
          </div>

          <div className="about-layout">
            <div className="story">
              {CV_DATA.aboutParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
              <Reveal className="info-panel">
                <h3>Education</h3>
                {CV_DATA.education.map((edu) => (
                  <div key={edu.institution}>
                    <div className="edu-period">
                      {edu.period} · {edu.location}
                    </div>
                    <div className="edu-name">{edu.institution}</div>
                    <div className="edu-degree">{edu.degree}</div>
                    <p className="edu-focus">{edu.focus}</p>
                  </div>
                ))}
              </Reveal>

              <Reveal delay={60} className="info-panel">
                <h3>Key Metrics</h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {CV_DATA.highlights.map((item) => (
                    <div
                      key={item.label}
                      style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}
                    >
                      <strong
                        style={{
                          minWidth: 52,
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.15rem',
                        }}
                      >
                        {item.value}
                      </strong>
                      <span className="muted-text" style={{ fontSize: '0.85rem' }}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section id="experience" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-index">02 / Experience &amp; Delivery</span>
              <h2 className="section-title">Work &amp; Partner Systems</h2>
              <p className="section-subtitle">
                End-to-end delivery across private partner school platforms, Rust serverless
                backends, deep learning pipelines, and hardware IoT.
              </p>
            </div>
          </div>

          <div className="inst-grid">
            {CV_DATA.institutionalProjects.map((proj, idx) => (
              <Reveal as="article" key={proj.repo} delay={idx * 50} className="inst-card">
                <div className="inst-head">
                  <span className="chip chip-mono">{proj.role}</span>
                  <span className="chip chip-mono">Private Partner</span>
                </div>
                <h3>{proj.title}</h3>
                <div className="inst-org">
                  {proj.org} · <span className="mono">{proj.repo}</span>
                </div>
                <p className="inst-desc">{proj.description}</p>
                <div className="chip-row" style={{ marginTop: 14 }}>
                  {proj.stack.map((tech) => (
                    <span key={tech} className="chip chip-mono">
                      {tech}
                    </span>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>

          <ul className="exp-list">
            {CV_DATA.experiences.map((exp, idx) => (
              <Reveal as="li" key={`${exp.title}-${exp.period}`} delay={idx * 40} className="exp-row">
                <div>
                  <div className="exp-period">{exp.period}</div>
                  <div className="exp-org">{exp.organization}</div>
                </div>

                <div>
                  <div className="exp-role">{exp.role}</div>
                  <h3 className="exp-title">{exp.title}</h3>
                  <ul className="exp-bullets">
                    {exp.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <div className="exp-foot">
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
                          <ArrowUpRight size={13} />
                        </button>
                      )}
                      {exp.liveUrl && (
                        <a href={exp.liveUrl} target="_blank" rel="noreferrer" className="text-link">
                          Live site
                          <ArrowUpRight size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
