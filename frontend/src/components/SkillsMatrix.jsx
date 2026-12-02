import { Code2, Cpu, Database, Globe, PenTool, Users, Wrench } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { Reveal } from './Reveal.jsx';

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
        <div className="section-head">
          <div>
            <span className="eyebrow">
              <Wrench size={14} />
              <span>Capabilities</span>
            </span>
            <h2 className="section-title">Technical Stack &amp; Skills</h2>
            <p className="section-subtitle">
              Full-stack JavaScript, embedded IoT hardware, machine learning pipelines, and
              structured project documentation.
            </p>
          </div>
        </div>

        <div className="skills-grid">
          {CV_DATA.skillGroups.map((group, idx) => {
            const Icon = SKILL_ICONS[group.icon] || Code2;
            return (
              <Reveal
                as="article"
                key={group.title}
                delay={idx * 50}
                className="card skill-card glow-border"
                style={{ '--accent': group.accent }}
              >
                <div className="skill-head">
                  <div>
                    <span className="icon-chip">
                      <Icon size={18} />
                    </span>
                    <h3>{group.title}</h3>
                  </div>
                  <span className="skill-count">{group.items.length}</span>
                </div>

                <div className="chip-row">
                  {group.items.map((item) => (
                    <span key={item} className="chip chip-mono">
                      {item}
                    </span>
                  ))}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
