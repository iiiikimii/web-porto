import { CV_DATA } from '../data/portfolioData.js';
import { Reveal } from './Reveal.jsx';

export function SkillsMatrix() {
  return (
    <section id="skills" className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-index">04 / Technical Stack</span>
            <h2 className="section-title">Languages, Frameworks &amp; Tools</h2>
          </div>
        </div>

        <div className="skills-table">
          {CV_DATA.skillGroups.map((group, idx) => (
            <Reveal key={group.title} delay={idx * 35} className="skill-row">
              <div className="skill-cat">{group.title}</div>
              <div className="chip-row">
                {group.items.map((item) => (
                  <span key={item} className="chip chip-mono">
                    {item}
                  </span>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
