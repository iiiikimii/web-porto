import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { useActiveSection, useLockBody } from '../hooks/useUi.js';

const STATUS = {
  'live-sse': { label: 'Live Rust SSE', dot: '' },
  'live-vercel': { label: 'Live Rust API', dot: '' },
  'static-github': { label: 'Live API', dot: '' },
  reconnecting: { label: 'Reconnecting', dot: 'warn' },
  connecting: { label: 'Connecting', dot: 'warn' },
  offline: { label: 'Cached', dot: 'off' },
};

export function Navbar({ theme, onToggleTheme, connectionMode, scrolled }) {
  const [open, setOpen] = useState(false);
  const active = useActiveSection(['top', ...CV_DATA.navLinks.map((l) => l.id)]);
  const status = STATUS[connectionMode] || STATUS.connecting;

  useLockBody(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onResize = () => window.innerWidth > 920 && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <header className={`nav-wrap ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="container" style={{ position: 'relative' }}>
        <nav className="nav" aria-label="Primary">
          <a href="#top" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-mark">KB</span>
            <span>{CV_DATA.brandHandle}</span>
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
              <span className={`pulse-dot ${status.dot}`} />
              <span className="status-text">{status.label}</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? <X size={19} /> : <Menu size={19} />}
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
                  <ArrowUpRight size={16} />
                </a>
              </li>
            ))}
          </ul>
          <a
            href="#contact"
            className="btn btn-primary"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
          >
            Let&apos;s work together
          </a>
        </div>
      </div>
    </header>
  );
}
