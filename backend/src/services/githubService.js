import crypto from 'node:crypto';
import { FEATURED_APPS_META } from '../data/cvData.js';

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Fetches and caches live GitHub data for a given account using ETag conditional
 * requests, and emits real-time updates when repositories or public events change.
 */
export class GitHubService {
  constructor({
    username = 'iiiikimii',
    token = '',
    syncIntervalMs = 30000,
    fetchImpl = fetch,
    onUpdate = null,
  } = {}) {
    this.username = username;
    this.token = token;
    this.syncIntervalMs = syncIntervalMs;
    this.fetchImpl = fetchImpl;
    this.onUpdate = onUpdate;

    this.etags = new Map();
    this.cache = {
      profile: null,
      repos: [],
      languages: [],
      activity: [],
      repoDetails: new Map(),
      lastSyncedAt: null,
      lastFingerprint: null,
      rateLimit: null,
      lastError: null,
    };

    this.pollTimer = null;
    this.syncInFlight = null;
  }

  buildHeaders(cacheKey) {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'kimi-portfolio-backend/1.0',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    const etag = this.etags.get(cacheKey);
    if (etag) {
      headers['If-None-Match'] = etag;
    }
    return headers;
  }

  async requestGitHub(path, cacheKey = path) {
    const url = `${GITHUB_API_BASE}${path}`;
    const res = await this.fetchImpl(url, {
      headers: this.buildHeaders(cacheKey),
      signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(10000) : undefined,
    });

    const limit = res.headers.get('x-ratelimit-limit');
    const remaining = res.headers.get('x-ratelimit-remaining');
    const reset = res.headers.get('x-ratelimit-reset');
    if (limit !== null && remaining !== null) {
      this.cache.rateLimit = {
        limit: Number(limit),
        remaining: Number(remaining),
        resetAt: reset ? new Date(Number(reset) * 1000).toISOString() : null,
      };
    }

    if (res.status === 304) {
      return { notModified: true, data: null };
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`GitHub API ${res.status} on ${path}: ${body.slice(0, 200)}`);
    }

    const newEtag = res.headers.get('etag');
    if (newEtag) {
      this.etags.set(cacheKey, newEtag);
    }

    const data = await res.json();
    return { notModified: false, data };
  }

  enrichRepo(repo) {
    const meta = FEATURED_APPS_META[repo.name] || null;
    const isProfileReadme = repo.name.toLowerCase() === this.username.toLowerCase();
    return {
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      title: meta?.title || repo.name.replace(/[_-]+/g, ' '),
      category: meta?.category || (repo.language ? `${repo.language} Project` : 'Repository'),
      accent: meta?.accent || '#60a5fa',
      featured: Boolean(meta?.featured),
      isProfileReadme,
      description: meta?.tagline || repo.description || 'Open-source repository on GitHub.',
      summary: meta?.summary || repo.description || null,
      highlights: meta?.highlights || [],
      stack: meta?.stack || (repo.language ? [repo.language] : []),
      icon: meta?.icon || 'folder-git-2',
      language: repo.language,
      topics: Array.isArray(repo.topics) ? repo.topics : [],
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      watchers: repo.watchers_count ?? 0,
      openIssues: repo.open_issues_count ?? 0,
      isFork: Boolean(repo.fork),
      archived: Boolean(repo.archived),
      defaultBranch: repo.default_branch || 'main',
      htmlUrl: repo.html_url,
      liveUrl: meta?.liveUrl || normalizeUrl(repo.homepage) || null,
      altLiveUrl: meta?.altLiveUrl || null,
      createdAt: repo.created_at,
      updatedAt: repo.updated_at,
      pushedAt: repo.pushed_at,
    };
  }

  computeLanguages(repos) {
    const counts = new Map();
    for (const repo of repos) {
      if (!repo.language || repo.isProfileReadme) continue;
      counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
    }
    const total = Array.from(counts.values()).reduce((sum, n) => sum + n, 0) || 1;
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }

  summarizeEvents(events) {
    return (events || []).slice(0, 15).map((ev) => {
      const repoName = ev.repo?.name?.replace(`${this.username}/`, '') || ev.repo?.name || 'repository';
      let summary = ev.type.replace(/Event$/, '');
      if (ev.type === 'PushEvent') {
        const commits = ev.payload?.commits || [];
        const latestMsg = commits[commits.length - 1]?.message?.split('\n')[0];
        summary = latestMsg ? `Pushed: ${latestMsg}` : `Pushed ${ev.payload?.size || 1} commit(s)`;
      } else if (ev.type === 'CreateEvent') {
        summary = `Created ${ev.payload?.ref_type || 'item'}${ev.payload?.ref ? ` (${ev.payload.ref})` : ''}`;
      } else if (ev.type === 'WatchEvent') {
        summary = 'Starred repository';
      } else if (ev.type === 'ForkEvent') {
        summary = 'Forked repository';
      }
      return {
        id: ev.id,
        type: ev.type,
        repo: repoName,
        fullRepo: ev.repo?.name || repoName,
        summary,
        createdAt: ev.created_at,
      };
    });
  }

  computeFingerprint(repos, activity) {
    const repoSig = repos
      .map((r) => `${r.id}:${r.pushedAt}:${r.updatedAt}:${r.stars}:${r.forks}:${r.liveUrl || ''}`)
      .join('|');
    const eventSig = activity[0]?.id || 'none';
    return crypto.createHash('sha1').update(`${repoSig}::${eventSig}`).digest('hex');
  }

  /**
   * Synchronizes profile, repositories, and recent activity from GitHub.
   * When force=true, clears ETags first (e.g. right after a Webhook or manual sync).
   */
  async sync({ force = false, source = 'poll' } = {}) {
    if (this.syncInFlight) return this.syncInFlight;

    if (
      !force &&
      this.cache.rateLimit?.remaining === 0 &&
      this.cache.rateLimit?.resetAt &&
      Date.now() < new Date(this.cache.rateLimit.resetAt).getTime()
    ) {
      return {
        ok: false,
        rateLimited: true,
        error: this.cache.lastError || 'GitHub API rate limit reached; waiting for reset.',
        syncedAt: this.cache.lastSyncedAt,
      };
    }

    this.syncInFlight = (async () => {
      if (force) {
        this.etags.clear();
      }

      try {
        const [profileSettled, reposSettled, eventsSettled] = await Promise.allSettled([
          this.requestGitHub(`/users/${this.username}`, 'profile'),
          this.requestGitHub(`/users/${this.username}/repos?sort=updated&per_page=100&type=owner`, 'repos'),
          this.requestGitHub(`/users/${this.username}/events/public?per_page=20`, 'events'),
        ]);

        const errors = [];

        if (profileSettled.status === 'fulfilled') {
          const profileRes = profileSettled.value;
          if (!profileRes.notModified && profileRes.data) {
            const u = profileRes.data;
            this.cache.profile = {
              login: u.login,
              name: u.name,
              bio: u.bio,
              avatarUrl: u.avatar_url,
              htmlUrl: u.html_url,
              location: u.location,
              blog: u.blog,
              publicRepos: u.public_repos,
              followers: u.followers,
              following: u.following,
              updatedAt: u.updated_at,
            };
          }
        } else {
          errors.push(profileSettled.reason?.message || 'Profile sync failed');
        }

        if (reposSettled.status === 'fulfilled') {
          const reposRes = reposSettled.value;
          if (!reposRes.notModified && Array.isArray(reposRes.data)) {
            const enriched = reposRes.data
              .map((r) => this.enrichRepo(r))
              .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));
            this.cache.repos = enriched;
            this.cache.languages = this.computeLanguages(enriched);
          }
        } else {
          errors.push(reposSettled.reason?.message || 'Repos sync failed');
        }

        if (eventsSettled.status === 'fulfilled') {
          const eventsRes = eventsSettled.value;
          if (!eventsRes.notModified && Array.isArray(eventsRes.data)) {
            this.cache.activity = this.summarizeEvents(eventsRes.data);
          }
        } else {
          errors.push(eventsSettled.reason?.message || 'Events sync failed');
        }

        if (profileSettled.status === 'rejected' && reposSettled.status === 'rejected') {
          throw new Error(errors.join('; '));
        }

        const nextFingerprint = this.computeFingerprint(this.cache.repos, this.cache.activity);
        const changed =
          this.cache.lastFingerprint !== null && nextFingerprint !== this.cache.lastFingerprint;

        this.cache.lastFingerprint = nextFingerprint;
        this.cache.lastSyncedAt = new Date().toISOString();
        this.cache.lastError = errors.length > 0 && this.cache.repos.length === 0 ? errors[0] : null;

        if ((changed || source === 'webhook' || source === 'manual') && this.onUpdate) {
          this.onUpdate({
            source,
            changed,
            syncedAt: this.cache.lastSyncedAt,
            repoCount: this.cache.repos.length,
            latestActivity: this.cache.activity[0] || null,
            profile: this.cache.profile,
            repos: this.cache.repos,
            languages: this.cache.languages,
            activity: this.cache.activity,
          });
        }

        return {
          ok: true,
          changed,
          source,
          syncedAt: this.cache.lastSyncedAt,
        };
      } catch (err) {
        this.cache.lastError = err.message;
        return {
          ok: false,
          error: err.message,
          syncedAt: this.cache.lastSyncedAt,
        };
      } finally {
        this.syncInFlight = null;
      }
    })();

    return this.syncInFlight;
  }

  /**
   * Fetches single repository details, recent commits, and decoded README preview.
   */
  async getRepoDetail(repoName) {
    const safeName = encodeURIComponent(repoName);
    const cached = this.cache.repoDetails.get(repoName);
    if (cached && Date.now() - cached.fetchedAt < 60_000) {
      return cached.data;
    }

    const existing = this.cache.repos.find((r) => r.name.toLowerCase() === repoName.toLowerCase());

    const [repoRes, commitsRes, readmeRes] = await Promise.allSettled([
      this.requestGitHub(`/repos/${this.username}/${safeName}`, `repo:${repoName}`),
      this.requestGitHub(`/repos/${this.username}/${safeName}/commits?per_page=6`, `commits:${repoName}`),
      this.requestGitHub(`/repos/${this.username}/${safeName}/readme`, `readme:${repoName}`),
    ]);

    let baseRepo = cached?.data || existing;
    if (repoRes.status === 'fulfilled' && !repoRes.value.notModified && repoRes.value.data) {
      baseRepo = this.enrichRepo(repoRes.value.data);
    }

    if (!baseRepo) {
      const metaEntry = Object.entries(FEATURED_APPS_META).find(
        ([key]) => key.toLowerCase() === repoName.toLowerCase(),
      );
      if (metaEntry) {
        const [exactName, meta] = metaEntry;
        baseRepo = {
          id: exactName,
          name: exactName,
          fullName: `${this.username}/${exactName}`,
          title: meta.title,
          category: meta.category,
          accent: meta.accent,
          featured: Boolean(meta.featured),
          isProfileReadme: false,
          description: meta.tagline,
          summary: meta.summary,
          highlights: meta.highlights || [],
          stack: meta.stack || [],
          icon: meta.icon || 'folder-git-2',
          language: null,
          topics: [],
          stars: 0,
          forks: 0,
          watchers: 0,
          openIssues: 0,
          isFork: false,
          archived: false,
          defaultBranch: 'main',
          htmlUrl: `https://github.com/${this.username}/${exactName}`,
          liveUrl: meta.liveUrl || null,
          altLiveUrl: meta.altLiveUrl || null,
          createdAt: null,
          updatedAt: null,
          pushedAt: null,
        };
      }
    }

    if (!baseRepo) {
      return null;
    }

    let commits = cached?.data?.commits || [];
    if (
      commitsRes.status === 'fulfilled' &&
      !commitsRes.value.notModified &&
      Array.isArray(commitsRes.value.data)
    ) {
      commits = commitsRes.value.data.map((c) => ({
        sha: c.sha?.slice(0, 7),
        message: c.commit?.message?.split('\n')[0] || 'Commit',
        author: c.commit?.author?.name || this.username,
        date: c.commit?.author?.date,
        url: c.html_url,
      }));
    }

    let readmeExcerpt = cached?.data?.readmeExcerpt ?? null;
    if (
      readmeRes.status === 'fulfilled' &&
      !readmeRes.value.notModified &&
      readmeRes.value.data?.content
    ) {
      const decoded = Buffer.from(readmeRes.value.data.content, 'base64').toString('utf8');
      readmeExcerpt = decoded.slice(0, 2200);
    }

    const detail = {
      ...baseRepo,
      commits,
      readmeExcerpt,
    };

    this.cache.repoDetails.set(repoName, { fetchedAt: Date.now(), data: detail });
    return detail;
  }

  /**
   * Profile used when the GitHub API is unreachable or rate-limited. The avatar URL
   * points to GitHub's avatar CDN, which is not subject to REST API rate limits.
   */
  getFallbackProfile() {
    return {
      login: this.username,
      name: null,
      bio: null,
      avatarUrl: `https://avatars.githubusercontent.com/${this.username}?size=460`,
      htmlUrl: `https://github.com/${this.username}`,
      location: null,
      blog: null,
      publicRepos: this.cache.repos.length || null,
      followers: null,
      following: null,
      updatedAt: null,
      fallback: true,
    };
  }

  getSnapshot() {
    return {
      username: this.username,
      profile: this.cache.profile || this.getFallbackProfile(),
      repos: this.cache.repos,
      languages: this.cache.languages,
      activity: this.cache.activity,
      lastSyncedAt: this.cache.lastSyncedAt,
      rateLimit: this.cache.rateLimit,
      stale: Boolean(this.cache.lastError),
      lastError: this.cache.lastError,
    };
  }

  startPolling() {
    if (this.pollTimer) return;
    this.sync({ source: 'startup' });
    this.pollTimer = setInterval(() => {
      this.sync({ source: 'poll' });
    }, this.syncIntervalMs);
    this.pollTimer.unref?.();
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}

function normalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Verifies GitHub Webhook X-Hub-Signature-256 HMAC signature using timingSafeEqual.
 */
export function verifyGitHubSignature(rawBody, signatureHeader, secret) {
  if (!secret) return true;
  if (!signatureHeader || !rawBody) return false;
  const expected = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
