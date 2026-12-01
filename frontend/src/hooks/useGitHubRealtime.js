import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildOfflineFallbackRepos,
  CV_DATA,
  FALLBACK_FEATURED_META,
} from '../data/portfolioData.js';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function normalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function enrichFallbackRepo(repo) {
  const meta = FALLBACK_FEATURED_META[repo.name];
  return {
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    title: meta?.title || repo.name.replace(/[_-]+/g, ' '),
    category: meta?.category || (repo.language ? `${repo.language} Project` : 'Repository'),
    accent: meta?.accent || '#60a5fa',
    featured: Boolean(meta?.featured),
    icon: meta?.icon || 'folder-git-2',
    isProfileReadme: repo.name.toLowerCase() === CV_DATA.githubUsername.toLowerCase(),
    description: meta?.description || repo.description || 'Open-source repository on GitHub.',
    summary: meta?.summary || repo.description || null,
    highlights: meta?.highlights || [],
    stack: meta?.stack || (repo.language ? [repo.language] : []),
    language: repo.language,
    topics: repo.topics || [],
    stars: repo.stargazers_count ?? 0,
    forks: repo.forks_count ?? 0,
    htmlUrl: repo.html_url,
    liveUrl: meta?.liveUrl || normalizeUrl(repo.homepage) || null,
    altLiveUrl: meta?.altLiveUrl || null,
    updatedAt: repo.updated_at,
    pushedAt: repo.pushed_at,
  };
}

/**
 * Connects to the Node.js backend via REST + Server-Sent Events (SSE) for real-time
 * GitHub updates. Gracefully falls back to direct GitHub REST polling or offline CV cache.
 */
export function useGitHubRealtime() {
  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [activity, setActivity] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connectionMode, setConnectionMode] = useState('connecting'); // live-sse | static-github | offline
  const [error, setError] = useState(null);
  const [liveNotice, setLiveNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  const showNotice = useCallback((message) => {
    setLiveNotice({ id: Date.now(), message });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setLiveNotice(null), 6000);
  }, []);

  const applySnapshot = useCallback((data) => {
    if (data.profile) setProfile(data.profile);
    if (Array.isArray(data.repos) && data.repos.length > 0) setRepos(data.repos);
    if (Array.isArray(data.languages) && data.languages.length > 0) setLanguages(data.languages);
    if (Array.isArray(data.activity)) setActivity(data.activity);
    if (data.lastSyncedAt || data.syncedAt) {
      setLastSyncedAt(data.lastSyncedAt || data.syncedAt);
    }
  }, []);

  const fetchDirectFromGitHub = useCallback(async () => {
    const username = CV_DATA.githubUsername;
    const [uRes, rRes, eRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100&type=owner`),
      fetch(`https://api.github.com/users/${username}/events/public?per_page=15`),
    ]);

    if (!uRes.ok || !rRes.ok) {
      throw new Error('Unable to reach GitHub API right now (rate limit or network).');
    }

    const [u, rawRepos, rawEvents] = await Promise.all([
      uRes.json(),
      rRes.json(),
      eRes.ok ? eRes.json() : Promise.resolve([]),
    ]);

    const enriched = rawRepos
      .map(enrichFallbackRepo)
      .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));

    const langCounts = new Map();
    for (const r of enriched) {
      if (!r.language || r.isProfileReadme) continue;
      langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
    const total = Array.from(langCounts.values()).reduce((s, n) => s + n, 0) || 1;
    const computedLangs = Array.from(langCounts.entries())
      .map(([name, count]) => ({ name, count, percentage: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count);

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
      languages: computedLangs,
      activity: summarizedEvents,
      lastSyncedAt: new Date().toISOString(),
    });
    setConnectionMode('static-github');
  }, [applySnapshot]);

  const loadPortfolio = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/portfolio`);
      if (!res.ok) throw new Error(`Backend HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.repos) && data.repos.length > 0) {
        applySnapshot(data);
        setLoading(false);
        return true;
      }
      // Backend responded but has empty cache (e.g. startup rate-limited): try direct GitHub fallback
      await fetchDirectFromGitHub();
      setLoading(false);
      return true;
    } catch {
      try {
        await fetchDirectFromGitHub();
        setLoading(false);
        return false;
      } catch (ghErr) {
        setRepos((prev) => (prev.length > 0 ? prev : buildOfflineFallbackRepos()));
        setError(`${ghErr.message} Showing curated CV showcase.`);
        setConnectionMode('offline');
        setLoading(false);
        return false;
      }
    }
  }, [applySnapshot, fetchDirectFromGitHub]);

  const triggerManualSync = useCallback(async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/github/sync`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.ok !== false && Array.isArray(data.repos) && data.repos.length > 0) {
          applySnapshot(data);
          showNotice('Synced latest repositories from GitHub');
          return;
        }
      }
      await fetchDirectFromGitHub();
      showNotice('Refreshed directly from GitHub API');
    } catch {
      try {
        await fetchDirectFromGitHub();
        showNotice('Refreshed directly from GitHub API');
      } catch (err) {
        setError(err.message);
      }
    } finally {
      setSyncing(false);
    }
  }, [applySnapshot, fetchDirectFromGitHub, showNotice]);

  useEffect(() => {
    let eventSource = null;
    let fallbackPoll = null;
    let cancelled = false;

    (async () => {
      const backendReachable = await loadPortfolio();
      if (cancelled) return;

      if (backendReachable && typeof EventSource !== 'undefined') {
        eventSource = new EventSource(`${API_BASE}/api/stream`);

        eventSource.addEventListener('connected', () => {
          setConnectionMode('live-sse');
        });

        eventSource.addEventListener('github:update', (ev) => {
          try {
            const payload = JSON.parse(ev.data);
            applySnapshot(payload);
            const reason =
              payload.source === 'webhook'
                ? 'Live push received via GitHub Webhook!'
                : 'GitHub repositories updated in real time';
            showNotice(reason);
          } catch {
            // Ignore malformed SSE frame
          }
        });

        eventSource.onerror = () => {
          setConnectionMode((prev) => (prev === 'live-sse' ? 'reconnecting' : prev));
        };
      } else {
        fallbackPoll = setInterval(() => {
          fetchDirectFromGitHub().catch(() => {});
        }, 60000);
      }
    })();

    return () => {
      cancelled = true;
      eventSource?.close();
      if (fallbackPoll) clearInterval(fallbackPoll);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [applySnapshot, fetchDirectFromGitHub, loadPortfolio, showNotice]);

  const fetchRepoDetail = useCallback(async (repoName) => {
    try {
      const res = await fetch(`${API_BASE}/api/github/repos/${encodeURIComponent(repoName)}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback below
    }

    const [rRes, cRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${CV_DATA.githubUsername}/${encodeURIComponent(repoName)}`),
      fetch(
        `https://api.github.com/repos/${CV_DATA.githubUsername}/${encodeURIComponent(repoName)}/commits?per_page=5`,
      ),
    ]);
    if (!rRes.ok) throw new Error('Unable to load repository details from GitHub');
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
    error,
    liveNotice,
    dismissNotice: () => setLiveNotice(null),
    triggerManualSync,
    fetchRepoDetail,
  };
}
