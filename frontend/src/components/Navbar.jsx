import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { useActiveSection, useLockBody } from '../hooks/useUi.js';
import { assetUrl } from '../utils/ui.js';

const STATUS = {
  'live-sse': { label: 'Live Rust SSE', dot: '' },
  'live-vercel': { label: 'Live Rust API', dot: '' },
  'static-github': { label: 'Live API', dot: '' },
  reconnecting: { label: 'Reconnecting', dot: 'warn' },
  connecting: { label: 'Connecting', dot: 'warn' },
  offline: { label: 'Cached', dot: 'off' },
};

export function Navbar({ theme, onToggleTheme, connectionMode }) {
  const [open, setOpen] = useState(false);
  const active = useActiveSection(['top', ...CV_DATA.navLinks.map((l) => l.id)]);
  const status = STATUS[connectionMode] || STATUS.connecting;

  useLockBody(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onResize = () => window.innerWidth > 760 && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <header className={`nav-wrap ${open ? 'is-open' : ''}`}>
      <div className="container" style={{ height: '100%' }}>
        <nav className="nav" aria-label="Primary">
          <a href="#top" className="brand" onClick={() => setOpen(false)}>
            <img src={assetUrl('logo.jpg')} alt="Kimi Bashori logo" className="brand-logo" />
            <span>{CV_DATA.shortName}</span>
          </a>

          <ul className="nav-links">
            {CV_DATA.navLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  className={`nav-link ${active === link.id ? 'is-active' : ''}`}
                  aria-current={active === link.id ? 'true' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="nav-actions">
            <span className="status-pill" title={`GitHub sync: ${status.label} (@${CV_DATA.githubUsername})`}>
              <span className={`live-dot ${status.dot}`} />
              <span className="status-text">{status.label}</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </nav>

        <div id="mobile-menu" className="mobile-menu" aria-hidden={!open}>
          <ul>
            {CV_DATA.navLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  className={active === link.id ? 'is-active' : ''}
                  onClick={() => setOpen(false)}
                  tabIndex={open ? 0 : -1}
                >
                  {link.label}
                  <ArrowUpRight size={15} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
