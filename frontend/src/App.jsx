import { useCallback, useState } from 'react';
import { AboutTimeline } from './components/AboutTimeline.jsx';
import { AppsShowcase } from './components/AppsShowcase.jsx';
import { ContactSection } from './components/ContactSection.jsx';
import { HeroBento } from './components/HeroBento.jsx';
import { Navbar } from './components/Navbar.jsx';
import { RepoModal } from './components/RepoModal.jsx';
import { SkillsMatrix } from './components/SkillsMatrix.jsx';
import { ToastBanner } from './components/ToastBanner.jsx';
import { CV_DATA, FALLBACK_FEATURED_META } from './data/portfolioData.js';
import { useGitHubRealtime } from './hooks/useGitHubRealtime.js';
import { useTheme } from './hooks/useTheme.js';

export function App() {
  const { theme, toggleTheme } = useTheme();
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
        accent: meta?.accent || '#fafafa',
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

      <Navbar theme={theme} onToggleTheme={toggleTheme} connectionMode={connectionMode} />

      <main id="main-content">
        <HeroBento
          profile={profile}
          repos={repos}
          languages={languages}
          lastSyncedAt={lastSyncedAt}
          syncing={syncing}
          onSync={triggerManualSync}
        />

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
          <span>
            © {new Date().getFullYear()} {CV_DATA.shortName}
          </span>

          <ul className="footer-links">
            {CV_DATA.navLinks.map((link) => (
              <li key={link.id}>
                <a href={`#${link.id}`}>{link.label}</a>
              </li>
            ))}
          </ul>

          <a href={CV_DATA.githubUrl} target="_blank" rel="noreferrer">
            @{CV_DATA.githubUsername} ↗
          </a>
        </div>
      </footer>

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
