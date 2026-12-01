import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';

export function Navbar({ theme, onToggleTheme, connectionMode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const statusLabel =
    connectionMode === 'live-sse'
      ? `Live SSE · @${CV_DATA.githubUsername}`
      : connectionMode === 'static-github'
        ? `Live API · @${CV_DATA.githubUsername}`
        : connectionMode === 'reconnecting'
          ? 'Reconnecting…'
          : connectionMode === 'offline'
            ? 'Offline Cache'
            : 'Connecting…';

  const dotClass =
    connectionMode === 'offline'
      ? 'live-dot off'
      : connectionMode === 'reconnecting' || connectionMode === 'connecting'
        ? 'live-dot warn'
        : 'live-dot';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="brand">
          <span className="brand-mark">KB</span>
          <span>{CV_DATA.brandHandle}</span>
        </a>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Primary navigation">
          <a href="#about" className="nav-link" onClick={() => setMenuOpen(false)}>
            About &amp; Experience
          </a>
          <a href="#apps" className="nav-link" onClick={() => setMenuOpen(false)}>
            Apps &amp; GitHub
          </a>
          <a href="#skills" className="nav-link" onClick={() => setMenuOpen(false)}>
            Tech Stack
          </a>
          <a href="#contact" className="nav-link" onClick={() => setMenuOpen(false)}>
            Contact
          </a>
        </nav>

        <div className="nav-actions">
          <span className="live-pill" title="Real-time GitHub synchronization status">
            <span className={dotClass} />
            <span>{statusLabel}</span>
          </span>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
