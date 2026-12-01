import { useState } from 'react';
import { AboutTimeline } from './components/AboutTimeline.jsx';
import { AppsShowcase } from './components/AppsShowcase.jsx';
import { ContactSection } from './components/ContactSection.jsx';
import { HeroBento } from './components/HeroBento.jsx';
import { Navbar } from './components/Navbar.jsx';
import { RepoModal } from './components/RepoModal.jsx';
import { SkillsMatrix } from './components/SkillsMatrix.jsx';
import { ToastBanner } from './components/ToastBanner.jsx';
import { CV_DATA } from './data/portfolioData.js';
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
    error,
    liveNotice,
    dismissNotice,
    triggerManualSync,
    fetchRepoDetail,
  } = useGitHubRealtime();

  const [selectedRepo, setSelectedRepo] = useState(null);

  return (
    <>
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        connectionMode={connectionMode}
      />

      <main>
        <HeroBento
          profile={profile}
          repos={repos}
          languages={languages}
          lastSyncedAt={lastSyncedAt}
          syncing={syncing}
          onSync={triggerManualSync}
        />

        <AboutTimeline />

        <AppsShowcase
          repos={repos}
          languages={languages}
          activity={activity}
          loading={loading}
          syncing={syncing}
          error={error}
          onSync={triggerManualSync}
          onSelectRepo={setSelectedRepo}
        />

        <SkillsMatrix />

        <ContactSection apiBase={apiBase} />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>
            © {new Date().getFullYear()} {CV_DATA.fullName} · Built with React.js &amp; Node.js
          </span>
          <a href={CV_DATA.githubUrl} target="_blank" rel="noreferrer">
            Synced live with github.com/{CV_DATA.githubUsername} ↗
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
