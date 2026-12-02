import { CV_DATA } from '../data/portfolioData.js';

export function TechMarquee() {
  const items = [...CV_DATA.techMarquee, ...CV_DATA.techMarquee];

  return (
    <div className="marquee" aria-label="Core technologies">
      <div className="marquee-track">
        {items.map((item, idx) => (
          <span key={`${item}-${idx}`} className="marquee-item" aria-hidden={idx >= CV_DATA.techMarquee.length}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
