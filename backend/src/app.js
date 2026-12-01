import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { CV_PROFILE } from './data/cvData.js';
import { verifyGitHubSignature } from './services/githubService.js';

/**
 * Creates the Express application with REST API, SSE stream, GitHub webhook,
 * and optional production SPA static serving.
 */
export function createApp({
  githubService,
  sseBroker,
  webhookSecret = '',
  corsOrigin = '*',
  frontendDistDir = null,
  messagesFile = null,
} = {}) {
  const app = express();

  const allowedOrigins =
    corsOrigin === '*'
      ? true
      : corsOrigin
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: false,
    }),
  );

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  app.get('/api/health', (_req, res) => {
    const snap = githubService.getSnapshot();
    res.json({
      status: 'ok',
      username: snap.username,
      sseClients: sseBroker.getClientCount(),
      lastSyncedAt: snap.lastSyncedAt,
      repoCount: snap.repos.length,
      rateLimit: snap.rateLimit,
      stale: snap.stale,
    });
  });

  app.get('/api/portfolio', async (_req, res) => {
    if (!githubService.getSnapshot().lastSyncedAt) {
      await githubService.sync({ source: 'initial-request' });
    }
    res.json({
      cv: CV_PROFILE,
      ...githubService.getSnapshot(),
    });
  });

  app.get('/api/github/profile', async (_req, res) => {
    if (!githubService.getSnapshot().lastSyncedAt) {
      await githubService.sync({ source: 'initial-request' });
    }
    const snap = githubService.getSnapshot();
    res.json({
      profile: snap.profile,
      lastSyncedAt: snap.lastSyncedAt,
    });
  });

  app.get('/api/github/repos', async (req, res) => {
    if (!githubService.getSnapshot().lastSyncedAt) {
      await githubService.sync({ source: 'initial-request' });
    }
    const snap = githubService.getSnapshot();
    let repos = snap.repos;

    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const lang = typeof req.query.language === 'string' ? req.query.language.trim().toLowerCase() : '';
    const featured = req.query.featured === 'true';

    if (featured) {
      repos = repos.filter((r) => r.featured);
    }
    if (lang && lang !== 'all') {
      repos = repos.filter((r) => (r.language || '').toLowerCase() === lang);
    }
    if (q) {
      repos = repos.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          r.topics.some((t) => t.toLowerCase().includes(q)),
      );
    }

    res.json({
      repos,
      total: snap.repos.length,
      languages: snap.languages,
      lastSyncedAt: snap.lastSyncedAt,
      stale: snap.stale,
    });
  });

  app.get('/api/github/repos/:name', async (req, res) => {
    try {
      const detail = await githubService.getRepoDetail(req.params.name);
      if (!detail) {
        return res.status(404).json({ error: 'Repository not found' });
      }
      return res.json(detail);
    } catch (err) {
      return res.status(502).json({ error: err.message });
    }
  });

  app.get('/api/github/activity', async (_req, res) => {
    if (!githubService.getSnapshot().lastSyncedAt) {
      await githubService.sync({ source: 'initial-request' });
    }
    const snap = githubService.getSnapshot();
    res.json({
      activity: snap.activity,
      lastSyncedAt: snap.lastSyncedAt,
    });
  });

  app.post('/api/github/sync', async (_req, res) => {
    const result = await githubService.sync({ force: true, source: 'manual' });
    res.json({
      ...result,
      ...githubService.getSnapshot(),
    });
  });

  app.post('/api/github/webhook', async (req, res) => {
    const signature = req.get('x-hub-signature-256');
    if (!verifyGitHubSignature(req.rawBody, signature, webhookSecret)) {
      return res.status(401).json({ error: 'Invalid GitHub webhook signature' });
    }

    const eventType = req.get('x-github-event') || 'unknown';
    if (eventType === 'ping') {
      return res.json({ ok: true, event: 'ping', message: 'Webhook active' });
    }

    const repoName = req.body?.repository?.name || null;
    const syncResult = await githubService.sync({ force: true, source: 'webhook' });

    return res.json({
      ok: true,
      event: eventType,
      repository: repoName,
      syncedAt: syncResult.syncedAt,
      clientsNotified: sseBroker.getClientCount(),
    });
  });

  app.get('/api/stream', (req, res) => {
    const snap = githubService.getSnapshot();
    sseBroker.subscribe(req, res, {
      username: snap.username,
      lastSyncedAt: snap.lastSyncedAt,
      repoCount: snap.repos.length,
    });
  });

  app.post('/api/contact', async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please provide your name (at least 2 characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: 'Please write a message of at least 10 characters.' });
    }

    const entry = {
      id: `msg_${Date.now()}`,
      name,
      email,
      subject: subject || 'Portfolio Inquiry',
      message,
      receivedAt: new Date().toISOString(),
    };

    if (messagesFile) {
      try {
        await fs.mkdir(path.dirname(messagesFile), { recursive: true });
        let existing = [];
        try {
          const raw = await fs.readFile(messagesFile, 'utf8');
          existing = JSON.parse(raw);
          if (!Array.isArray(existing)) existing = [];
        } catch {
          existing = [];
        }
        existing.unshift(entry);
        await fs.writeFile(messagesFile, JSON.stringify(existing.slice(0, 100), null, 2));
      } catch (err) {
        console.error('Failed to persist contact message:', err.message);
      }
    }

    return res.status(201).json({
      ok: true,
      id: entry.id,
      receivedAt: entry.receivedAt,
      message: 'Thank you! Your message has been received by the backend.',
    });
  });

  if (frontendDistDir && existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(frontendDistDir, 'index.html'));
    });
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use((err, _req, res, _next) => {
    const status = err?.status || err?.statusCode || 500;
    const message = status === 400 ? 'Invalid JSON request payload' : err?.message || 'Internal server error';
    res.status(status).json({ error: message });
  });

  return app;
}
