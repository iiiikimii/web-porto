import { Code2, Cpu, Database, Globe, PenTool, Users, Wrench } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';

const SKILL_ICONS = {
  'code-2': Code2,
  globe: Globe,
  database: Database,
  cpu: Cpu,
  'pen-tool': PenTool,
  users: Users,
};

export function SkillsMatrix() {
  return (
    <section id="skills" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <Wrench size={14} />
              <span>Technology &amp; Skills</span>
            </span>
            <h2 className="section-title">Technical Stack &amp; Capabilities</h2>
            <p className="section-subtitle">
              Full-stack engineering, embedded IoT hardware, machine learning, and structured
              project management skills from my CV.
            </p>
          </div>
        </div>

        <div className="skills-grid">
          {CV_DATA.skillGroups.map((group) => {
            const Icon = SKILL_ICONS[group.icon] || Code2;
            return (
              <article key={group.title} className="card skill-card">
                <div className="skill-card-head">
                  <div className="app-icon-box" style={{ '--p-accent': group.accent }}>
                    <Icon size={18} />
                  </div>
                  <h3>{group.title}</h3>
                </div>
                <div className="tag-list">
                  {group.items.map((item) => (
                    <span key={item} className="tag">
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
