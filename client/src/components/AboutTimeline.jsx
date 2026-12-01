import { Briefcase, GraduationCap, User } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';

export function AboutTimeline() {
  return (
    <section id="about" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <User size={14} />
              <span>About &amp; Background</span>
            </span>
            <h2 className="section-title">Engineering &amp; Leadership Journey</h2>
            <p className="section-subtitle">
              Grounded in Informatics at Gunadarma University, combining software architecture,
              hardware IoT systems, deep learning pipelines, and team delivery.
            </p>
          </div>
        </div>

        <div className="about-grid">
          <div className="card about-story">
            <h3 style={{ fontSize: '1.25rem', marginBottom: 14 }}>About Me</h3>
            {CV_DATA.aboutParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}

            <div className="edu-box">
              <div className="eyebrow" style={{ marginBottom: 6 }}>
                <GraduationCap size={14} />
                <span>Education</span>
              </div>
              {CV_DATA.education.map((edu) => (
                <div key={edu.institution}>
                  <span className="edu-period">
                    {edu.period} · {edu.location}
                  </span>
                  <h4 style={{ fontSize: '1.08rem', marginTop: 4 }}>{edu.institution}</h4>
                  <p style={{ color: 'var(--text-main)', fontSize: '0.92rem', marginTop: 2 }}>
                    {edu.degree}
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: 4 }}>
                    {edu.focus}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="card timeline-card">
            <h3
              style={{
                fontSize: '1.25rem',
                marginBottom: 20,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Briefcase size={18} />
              <span>Work &amp; Project Experience</span>
            </h3>

            <ul className="timeline">
              {CV_DATA.experiences.map((exp) => (
                <li
                  key={`${exp.title}-${exp.period}`}
                  className="timeline-item"
                  style={{ '--item-accent': exp.accent }}
                >
                  <div className="tl-top">
                    <span className="tl-period">{exp.period}</span>
                    <span className="tl-role-badge">{exp.role}</span>
                  </div>
                  <h4 className="tl-title">{exp.title}</h4>
                  <div className="tl-org">{exp.organization}</div>
                  <ul className="tl-bullets">
                    {exp.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <div className="tag-list">
                    {exp.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
