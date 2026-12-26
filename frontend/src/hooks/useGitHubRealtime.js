import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildOfflineFallbackRepos,
  CV_DATA,
  FALLBACK_FEATURED_META,
} from '../data/portfolioData.js';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function withTimeout(ms) {
  return typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(ms) : undefined;
}

function normalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function computeLanguages(repos) {
  const counts = new Map();
  for (const r of repos) {
    if (!r.language || r.isProfileReadme) continue;
    counts.set(r.language, (counts.get(r.language) || 0) + 1);
  }
  const total = Array.from(counts.values()).reduce((s, n) => s + n, 0) || 1;
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count, percentage: Math.round((count / total) * 100) }))
    .sort((a, b) => b.count - a.count);
}

function enrichFallbackRepo(repo) {
  const meta = FALLBACK_FEATURED_META[repo.name];
  const isProfileReadme = repo.name.toLowerCase() === CV_DATA.githubUsername.toLowerCase();
  const liveUrl =
    meta?.liveUrl || (meta?.disableHomepage ? null : normalizeUrl(repo.homepage)) || null;
  return {
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    title: meta?.title || repo.name.replace(/[_-]+/g, ' '),
    category: meta?.category || (repo.language ? `${repo.language} Project` : 'Repository'),
    accent: meta?.accent || '#818cf8',
    featured: Boolean(meta?.featured) || (!isProfileReadme && Boolean(liveUrl) && !repo.fork),
    icon: meta?.icon || 'folder-git-2',
    isProfileReadme,
    description: meta?.description || repo.description || 'Open-source repository on GitHub.',
    summary: meta?.summary || repo.description || null,
    highlights: meta?.highlights || [],
    stack: meta?.stack || (repo.language ? [repo.language] : []),
    language: repo.language,
    topics: repo.topics || [],
    stars: repo.stargazers_count ?? 0,
    forks: repo.forks_count ?? 0,
    htmlUrl: repo.html_url,
    liveUrl,
    altLiveUrl: meta?.altLiveUrl || null,
    updatedAt: repo.updated_at,
    pushedAt: repo.pushed_at,
  };
}

/**
 * Connects to the Rust backend (Axum SSE locally, Vercel Serverless in production),
 * falling back cleanly to direct GitHub REST API or curated CV snapshot without ever stalling.
 */
export function useGitHubRealtime() {
  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState(() => buildOfflineFallbackRepos());
  const [languages, setLanguages] = useState(() => computeLanguages(buildOfflineFallbackRepos()));
  const [activity, setActivity] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connectionMode, setConnectionMode] = useState('connecting'); // live-sse | live-vercel | static-github | offline
  const [runtimeName, setRuntimeName] = useState('');
  const [notice, setNotice] = useState(null);
  const [liveNotice, setLiveNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setLiveNotice({ id: Date.now(), message });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setLiveNotice(null), 5000);
  }, []);

  const dismissToast = useCallback(() => setLiveNotice(null), []);

  const applySnapshot = useCallback((data) => {
    if (data.profile) {
      setProfile((prev) => (data.profile.fallback && prev && !prev.fallback ? prev : data.profile));
    }
    if (Array.isArray(data.repos) && data.repos.length > 0) {
      setRepos(data.repos);
      setNotice(null);
    }
    if (Array.isArray(data.languages) && data.languages.length > 0) setLanguages(data.languages);
    if (Array.isArray(data.activity) && data.activity.length > 0) setActivity(data.activity);
    if (data.lastSyncedAt || data.syncedAt) {
      setLastSyncedAt(data.lastSyncedAt || data.syncedAt);
    }
  }, []);

  const applyOfflineFallback = useCallback(() => {
    const offline = buildOfflineFallbackRepos();
    setRepos((prev) => (prev.length > 0 ? prev : offline));
    setLanguages((prev) => (prev.length > 0 ? prev : computeLanguages(offline)));
    setNotice(
      'GitHub API is temporarily rate-limited, so curated projects from my CV are shown. Live data refreshes automatically.',
    );
  }, []);

  const fetchDirectFromGitHub = useCallback(async () => {
    const username = CV_DATA.githubUsername;
    const signal = withTimeout(6000);
    const [uRes, rRes, eRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, { signal }),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100&type=owner`, {
        signal,
      }),
      fetch(`https://api.github.com/users/${username}/events/public?per_page=15`, { signal }),
    ]);

    if (!uRes.ok || !rRes.ok) {
      throw new Error('GitHub API unavailable (rate limit or network).');
    }

    const [u, rawRepos, rawEvents] = await Promise.all([
      uRes.json(),
      rRes.json(),
      eRes.ok ? eRes.json() : Promise.resolve([]),
    ]);

    const enriched = rawRepos
      .map(enrichFallbackRepo)
      .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));

    const summarizedEvents = (Array.isArray(rawEvents) ? rawEvents : []).slice(0, 12).map((ev) => ({
      id: ev.id,
      type: ev.type,
      repo: ev.repo?.name?.replace(`${username}/`, '') || ev.repo?.name,
      summary: ev.type === 'PushEvent' ? 'Pushed new commits' : ev.type.replace(/Event$/, ''),
      createdAt: ev.created_at,
    }));

    applySnapshot({
      profile: {
        login: u.login,
        name: u.name,
        bio: u.bio,
        avatarUrl: u.avatar_url,
        htmlUrl: u.html_url,
        publicRepos: u.public_repos,
        followers: u.followers,
        following: u.following,
      },
      repos: enriched,
      languages: computeLanguages(enriched),
      activity: summarizedEvents,
      lastSyncedAt: new Date().toISOString(),
    });
  }, [applySnapshot]);

  const loadPortfolio = useCallback(async () => {
    let backendOk = false;
    let isLocalSse = false;
    try {
      const res = await fetch(`${API_BASE}/api/portfolio`, { signal: withTimeout(6000) });
      const type = res.headers.get('content-type') || '';
      if (res.ok && type.includes('application/json')) {
        const data = await res.json();
        backendOk = true;
        isLocalSse = data.runtime === 'rust-axum';
        if (data.runtime) setRuntimeName(data.runtime);
        applySnapshot(data);
        if (Array.isArray(data.repos) && data.repos.length > 0) {
          setConnectionMode(isLocalSse ? 'live-sse' : 'live-vercel');
          if (data.stale) {
            setNotice(
              'GitHub API rate limit reached — showing curated CV projects while waiting for reset.',
            );
          }
          setLoading(false);
          return { backendOk: true, isLocalSse };
        }
      }
    } catch {
      // Backend unreachable or timed out — continue with direct GitHub fallback
    }

    try {
      await fetchDirectFromGitHub();
      setConnectionMode(backendOk ? 'live-vercel' : 'static-github');
    } catch {
      applyOfflineFallback();
      setConnectionMode(backendOk ? 'live-vercel' : 'offline');
    }
    setLoading(false);
    return { backendOk, isLocalSse };
  }, [applyOfflineFallback, applySnapshot, fetchDirectFromGitHub]);

  const triggerManualSync = useCallback(async () => {
    setSyncing(true);
    try {
      try {
        const res = await fetch(`${API_BASE}/api/github/sync`, {
          method: 'POST',
          signal: withTimeout(8000),
        });
        const type = res.headers.get('content-type') || '';
        if (res.ok && type.includes('application/json')) {
          const data = await res.json();
          if (data.ok !== false && Array.isArray(data.repos) && data.repos.length > 0) {
            applySnapshot(data);
            setConnectionMode(data.runtime === 'rust-axum' ? 'live-sse' : 'live-vercel');
            showToast(
              data.stale
                ? 'Backend online — GitHub API temporarily rate-limited'
                : 'Synced latest repositories from GitHub',
            );
            return;
          }
        }
      } catch {
        // fall through to direct GitHub
      }
      await fetchDirectFromGitHub();
      setConnectionMode('static-github');
      showToast('Refreshed directly from GitHub');
    } catch {
      applyOfflineFallback();
      setConnectionMode('offline');
      showToast('GitHub is rate-limited right now — try again in a few minutes');
    } finally {
      setSyncing(false);
    }
  }, [applyOfflineFallback, applySnapshot, fetchDirectFromGitHub, showToast]);

  useEffect(() => {
    let eventSource = null;
    let fallbackPoll = null;
    let sseWatchdog = null;
    let cancelled = false;

    (async () => {
      const { backendOk, isLocalSse } = await loadPortfolio();
      if (cancelled) return;

      if (backendOk && isLocalSse && typeof EventSource !== 'undefined') {
        eventSource = new EventSource(`${API_BASE}/api/stream`);
        let sseOpened = false;

        sseWatchdog = setTimeout(() => {
          if (!sseOpened && !cancelled) {
            eventSource?.close();
            setConnectionMode('live-vercel');
          }
        }, 4000);

        eventSource.addEventListener('connected', () => {
          sseOpened = true;
          clearTimeout(sseWatchdog);
          setConnectionMode('live-sse');
        });

        eventSource.addEventListener('github:update', (ev) => {
          try {
            const payload = JSON.parse(ev.data);
            applySnapshot(payload);
            showToast('GitHub repositories updated in real time via Rust SSE');
          } catch {
            // Ignore malformed SSE frame
          }
        });

        eventSource.onopen = () => {
          sseOpened = true;
          clearTimeout(sseWatchdog);
          setConnectionMode('live-sse');
        };

        eventSource.onerror = () => {
          if (!sseOpened) {
            eventSource?.close();
            setConnectionMode('live-vercel');
          } else {
            setConnectionMode('reconnecting');
          }
        };
      } else if (backendOk) {
        setConnectionMode('live-vercel');
        fallbackPoll = setInterval(() => {
          loadPortfolio().catch(() => {});
        }, 45000);
      } else {
        fallbackPoll = setInterval(() => {
          fetchDirectFromGitHub()
            .then(() => setConnectionMode('static-github'))
            .catch(() => {});
        }, 60000);
      }
    })();

    let lastFocusSync = Date.now();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFocusSync > 15000) {
        lastFocusSync = Date.now();
        loadPortfolio().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTimeout(sseWatchdog);
      eventSource?.close();
      if (fallbackPoll) clearInterval(fallbackPoll);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [applySnapshot, fetchDirectFromGitHub, loadPortfolio, showToast]);

  const fetchRepoDetail = useCallback(async (repoName) => {
    try {
      const res = await fetch(`${API_BASE}/api/github/repos/${encodeURIComponent(repoName)}`, {
        signal: withTimeout(6000),
      });
      const type = res.headers.get('content-type') || '';
      if (res.ok && type.includes('application/json')) return await res.json();
    } catch {
      // Fallback below
    }

    const signal = withTimeout(6000);
    const [rRes, cRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${CV_DATA.githubUsername}/${encodeURIComponent(repoName)}`, {
        signal,
      }),
      fetch(
        `https://api.github.com/repos/${CV_DATA.githubUsername}/${encodeURIComponent(repoName)}/commits?per_page=6`,
        { signal },
      ),
    ]);
    if (!rRes.ok) throw new Error('Commit history is unavailable right now (GitHub rate limit).');
    const r = await rRes.json();
    const commitsRaw = cRes.ok ? await cRes.json() : [];
    return {
      ...enrichFallbackRepo(r),
      commits: (Array.isArray(commitsRaw) ? commitsRaw : []).map((c) => ({
        sha: c.sha?.slice(0, 7),
        message: c.commit?.message?.split('\n')[0] || 'Commit',
        author: c.commit?.author?.name || CV_DATA.githubUsername,
        date: c.commit?.author?.date,
        url: c.html_url,
      })),
      readmeExcerpt: null,
    };
  }, []);

  return {
    apiBase: API_BASE,
    profile,
    repos,
    languages,
    activity,
    lastSyncedAt,
    loading,
    syncing,
    connectionMode,
    runtimeName,
    notice,
    liveNotice,
    dismissNotice: dismissToast,
    triggerManualSync,
    fetchRepoDetail,
  };
}
