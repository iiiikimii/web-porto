import { useCallback, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AboutTimeline } from './components/AboutTimeline.jsx';
import { AppsShowcase } from './components/AppsShowcase.jsx';
import { ContactSection } from './components/ContactSection.jsx';
import { HeroBento } from './components/HeroBento.jsx';
import { Navbar } from './components/Navbar.jsx';
import { RepoModal } from './components/RepoModal.jsx';
import { SkillsMatrix } from './components/SkillsMatrix.jsx';
import { TechMarquee } from './components/TechMarquee.jsx';
import { ToastBanner } from './components/ToastBanner.jsx';
import { CV_DATA, FALLBACK_FEATURED_META } from './data/portfolioData.js';
import { useGitHubRealtime } from './hooks/useGitHubRealtime.js';
import { useTheme } from './hooks/useTheme.js';
import { useScrollState } from './hooks/useUi.js';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { progress, scrolled } = useScrollState(24);
  const {
    apiBase,
    profile,
    repos,
    languages,
    activity,
    lastSyncedAt,
    loading,
    syncing,
    connectionMode,
    notice,
    liveNotice,
    dismissNotice,
    triggerManualSync,
    fetchRepoDetail,
  } = useGitHubRealtime();

  const [selectedRepo, setSelectedRepo] = useState(null);

  const handleSelectRepoByName = useCallback(
    (repoName) => {
      const found = repos.find((r) => r.name.toLowerCase() === repoName.toLowerCase());
      if (found) {
        setSelectedRepo(found);
        return;
      }
      const meta = FALLBACK_FEATURED_META[repoName];
      setSelectedRepo({
        id: repoName,
        name: repoName,
        fullName: `${CV_DATA.githubUsername}/${repoName}`,
        title: meta?.title || repoName,
        category: meta?.category || 'Project',
        accent: meta?.accent || '#8b5cf6',
        description: meta?.description || '',
        summary: meta?.summary || null,
        stack: meta?.stack || [],
        language: meta?.language || null,
        htmlUrl: `${CV_DATA.githubUrl}/${repoName}`,
        liveUrl: meta?.liveUrl || null,
        altLiveUrl: meta?.altLiveUrl || null,
      });
    },
    [repos],
  );

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div
        className="scroll-progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        connectionMode={connectionMode}
        scrolled={scrolled}
      />

      <main id="main-content">
        <HeroBento
          profile={profile}
          repos={repos}
          languages={languages}
          lastSyncedAt={lastSyncedAt}
          syncing={syncing}
          onSync={triggerManualSync}
        />

        <TechMarquee />

        <AboutTimeline onSelectRepoName={handleSelectRepoByName} />

        <AppsShowcase
          repos={repos}
          languages={languages}
          activity={activity}
          loading={loading}
          syncing={syncing}
          notice={notice}
          onSync={triggerManualSync}
          onSelectRepo={setSelectedRepo}
        />

        <SkillsMatrix />

        <ContactSection apiBase={apiBase} />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <a href="#top" className="brand">
            <span className="brand-mark">KB</span>
            <span>{CV_DATA.brandHandle}</span>
          </a>

          <ul className="footer-links">
            {CV_DATA.navLinks.map((link) => (
              <li key={link.id}>
                <a href={`#${link.id}`}>{link.label}</a>
              </li>
            ))}
          </ul>

          <span className="footer-copy">
            © {new Date().getFullYear()} {CV_DATA.shortName} ·{' '}
            <a href={CV_DATA.githubUrl} target="_blank" rel="noreferrer">
              @{CV_DATA.githubUsername} ↗
            </a>
          </span>
        </div>
      </footer>

      <button
        type="button"
        className={`back-to-top ${scrolled ? 'is-visible' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        title="Back to top"
      >
        <ArrowUp size={18} />
      </button>

      <RepoModal
        repo={selectedRepo}
        fetchRepoDetail={fetchRepoDetail}
        onClose={() => setSelectedRepo(null)}
      />

      <ToastBanner notice={liveNotice} onDismiss={dismissNotice} />
    </>
  );
}

export default App;
