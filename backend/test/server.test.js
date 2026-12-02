import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import { GitHubService, verifyGitHubSignature } from '../src/services/githubService.js';
import { SseBroker } from '../src/services/sseBroker.js';

function createMockFetch() {
  return async (url) => {
    const headers = new Headers({
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '59',
      etag: '"mock-etag-1"',
    });

    if (url.endsWith('/users/iiiikimii')) {
      return new Response(
        JSON.stringify({
          login: 'iiiikimii',
          name: 'Kimi Bashori',
          bio: 'Informatics student & developer',
          avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4',
          html_url: 'https://github.com/iiiikimii',
          public_repos: 2,
          followers: 5,
          following: 3,
          updated_at: '2026-11-24T00:00:00Z',
        }),
        { status: 200, headers },
      );
    }

    if (url.includes('/repos?')) {
      return new Response(
        JSON.stringify([
          {
            id: 101,
            name: 'Prediksi_Saham',
            full_name: 'iiiikimii/Prediksi_Saham',
            description: null,
            language: 'Jupyter Notebook',
            topics: ['deep-learning', 'rnn'],
            stargazers_count: 4,
            forks_count: 1,
            watchers_count: 4,
            open_issues_count: 0,
            fork: false,
            archived: false,
            default_branch: 'main',
            html_url: 'https://github.com/iiiikimii/Prediksi_Saham',
            homepage: 'https://prediksi-saham.vercel.app',
            created_at: '2026-11-01T00:00:00Z',
            updated_at: '2026-11-24T18:09:54Z',
            pushed_at: '2026-11-24T18:09:54Z',
          },
          {
            id: 102,
            name: 'RFIDxIoT',
            full_name: 'iiiikimii/RFIDxIoT',
            description: 'ESP32 RFID attendance system',
            language: 'JavaScript',
            topics: ['iot', 'esp32'],
            stargazers_count: 2,
            forks_count: 0,
            watchers_count: 2,
            open_issues_count: 0,
            fork: false,
            archived: false,
            default_branch: 'main',
            html_url: 'https://github.com/iiiikimii/RFIDxIoT',
            homepage: null,
            created_at: '2026-06-01T00:00:00Z',
            updated_at: '2026-09-29T15:27:11Z',
            pushed_at: '2026-09-29T15:27:11Z',
          },
        ]),
        { status: 200, headers },
      );
    }

    if (url.includes('/events/public')) {
      return new Response(
        JSON.stringify([
          {
            id: 'evt-1',
            type: 'PushEvent',
            repo: { name: 'iiiikimii/Prediksi_Saham' },
            payload: { size: 1, commits: [{ message: 'Update IDX sector model' }] },
            created_at: '2026-11-24T18:09:54Z',
          },
        ]),
        { status: 200, headers },
      );
    }

    return new Response(JSON.stringify({ message: 'Not found' }), { status: 404, headers });
  };
}

test('verifyGitHubSignature validates HMAC-SHA256 payloads', () => {
  const secret = 'super-secret';
  const payload = Buffer.from(JSON.stringify({ ref: 'refs/heads/main' }));
  const validSig = `sha256=${crypto.createHmac('sha256', secret).update(payload).digest('hex')}`;

  assert.equal(verifyGitHubSignature(payload, validSig, secret), true);
  assert.equal(verifyGitHubSignature(payload, 'sha256=deadbeef', secret), false);
});

test('API endpoints serve enriched GitHub repos, handle webhooks, and validate contact form', async () => {
  const sseBroker = new SseBroker({ heartbeatMs: 60000 });
  const broadcasts = [];
  const originalBroadcast = sseBroker.broadcast.bind(sseBroker);
  sseBroker.broadcast = (event, data) => {
    broadcasts.push({ event, data });
    return originalBroadcast(event, data);
  };

  const githubService = new GitHubService({
    username: 'iiiikimii',
    fetchImpl: createMockFetch(),
    onUpdate: (payload) => sseBroker.broadcast('github:update', payload),
  });

  const secret = 'test-webhook-secret';
  const app = createApp({
    githubService,
    sseBroker,
    webhookSecret: secret,
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  try {
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const portfolioRes = await fetch(`${base}/api/portfolio`);
    assert.equal(portfolioRes.status, 200);
    const portfolio = await portfolioRes.json();
    assert.equal(portfolio.cv.handle, 'iiiikimii');
    assert.equal(portfolio.repos.length, 2);
    assert.equal(portfolio.repos[0].title, 'Multi-Sector IDX Stock Forecasting');
    assert.equal(portfolio.repos[0].liveUrl, 'https://prediksi-saham.vercel.app');

    const filteredRes = await fetch(`${base}/api/github/repos?language=JavaScript`);
    const filtered = await filteredRes.json();
    assert.equal(filtered.repos.length, 1);
    assert.equal(filtered.repos[0].name, 'RFIDxIoT');

    // Invalid webhook signature -> 401
    const badWebhook = await fetch(`${base}/api/github/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-github-event': 'push',
        'x-hub-signature-256': 'sha256=invalid',
      },
      body: JSON.stringify({ repository: { name: 'RFIDxIoT' } }),
    });
    assert.equal(badWebhook.status, 401);

    // Valid webhook signature -> 200 + SSE broadcast
    const bodyStr = JSON.stringify({ repository: { name: 'RFIDxIoT' } });
    const sig = `sha256=${crypto.createHmac('sha256', secret).update(bodyStr).digest('hex')}`;
    const goodWebhook = await fetch(`${base}/api/github/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-github-event': 'push',
        'x-hub-signature-256': sig,
      },
      body: bodyStr,
    });
    assert.equal(goodWebhook.status, 200);
    const webhookJson = await goodWebhook.json();
    assert.equal(webhookJson.ok, true);
    assert.equal(broadcasts.some((b) => b.event === 'github:update' && b.data.source === 'webhook'), true);

    // Contact form validation
    const invalidContact = await fetch(`${base}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad', message: 'hi' }),
    });
    assert.equal(invalidContact.status, 400);

    const validContact = await fetch(`${base}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Recruiter',
        email: 'recruiter@example.com',
        subject: 'Internship',
        message: 'Hello Kimi, would love to discuss an engineering role.',
      }),
    });
    assert.equal(validContact.status, 201);

    // Unknown /api route returns JSON 404
    const notFoundApi = await fetch(`${base}/api/unknown-route`);
    assert.equal(notFoundApi.status, 404);
    const notFoundJson = await notFoundApi.json();
    assert.equal(notFoundJson.error, 'API endpoint not found');

    // Malformed JSON returns clean 400 JSON error
    const badJson = await fetch(`${base}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(badJson.status, 400);
    const badJsonBody = await badJson.json();
    assert.equal(badJsonBody.error, 'Invalid JSON request payload');
  } finally {
    sseBroker.stop();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('getRepoDetail preserves commits and README on 304 Not Modified responses', async () => {
  let callCount = 0;
  const service = new GitHubService({
    username: 'iiiikimii',
    fetchImpl: async (url, init) => {
      callCount += 1;
      const hasEtag = Boolean(init?.headers?.['If-None-Match']);
      if (hasEtag) {
        return new Response(null, { status: 304, headers: new Headers() });
      }
      if (url.endsWith('/repos/iiiikimii/Prediksi_Saham')) {
        return new Response(
          JSON.stringify({
            id: 101,
            name: 'Prediksi_Saham',
            full_name: 'iiiikimii/Prediksi_Saham',
            html_url: 'https://github.com/iiiikimii/Prediksi_Saham',
            language: 'Jupyter Notebook',
            stargazers_count: 4,
            forks_count: 1,
            pushed_at: '2026-11-24T18:09:54Z',
            updated_at: '2026-11-24T18:09:54Z',
          }),
          { status: 200, headers: new Headers({ etag: '"repo-etag"' }) },
        );
      }
      if (url.includes('/commits')) {
        return new Response(
          JSON.stringify([
            {
              sha: 'abcdef1234567',
              commit: { message: 'Initial model', author: { name: 'Kimi', date: '2026-11-24T00:00:00Z' } },
              html_url: 'https://github.com/iiiikimii/Prediksi_Saham/commit/abcdef1',
            },
          ]),
          { status: 200, headers: new Headers({ etag: '"commits-etag"' }) },
        );
      }
      if (url.includes('/readme')) {
        return new Response(
          JSON.stringify({ content: Buffer.from('# Prediksi Saham').toString('base64') }),
          { status: 200, headers: new Headers({ etag: '"readme-etag"' }) },
        );
      }
      return new Response('{}', { status: 404 });
    },
  });

  const first = await service.getRepoDetail('Prediksi_Saham');
  assert.equal(first.commits.length, 1);
  assert.equal(first.readmeExcerpt, '# Prediksi Saham');

  // Force cache TTL expiry so next call hits 304 Not Modified via ETag
  service.cache.repoDetails.get('Prediksi_Saham').fetchedAt = 0;
  const second = await service.getRepoDetail('Prediksi_Saham');
  assert.equal(second.commits.length, 1);
  assert.equal(second.readmeExcerpt, '# Prediksi Saham');
  assert.equal(callCount, 6);
});

test('getRepoDetail falls back to curated CV metadata when GitHub rate limit is exceeded', async () => {
  const service = new GitHubService({
    username: 'iiiikimii',
    fetchImpl: async () =>
      new Response(JSON.stringify({ message: 'API rate limit exceeded' }), {
        status: 403,
        headers: new Headers({
          'x-ratelimit-limit': '60',
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600),
        }),
      }),
  });

  const detail = await service.getRepoDetail('Prediksi_Saham');
  assert.equal(detail.name, 'Prediksi_Saham');
  assert.equal(detail.title, 'Multi-Sector IDX Stock Forecasting');
  assert.equal(detail.liveUrl, 'https://prediksi-saham.vercel.app');

  const syncRes = await service.sync({ source: 'poll' });
  assert.equal(syncRes.ok, false);

  // Snapshot still exposes a renderable avatar even without GitHub API access
  const snap = service.getSnapshot();
  assert.equal(snap.profile.login, 'iiiikimii');
  assert.match(snap.profile.avatarUrl, /^https:\/\/avatars\.githubusercontent\.com\/iiiikimii/);
  assert.equal(snap.profile.fallback, true);
});
