import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { GitHubService } from './services/githubService.js';
import { SseBroker } from './services/sseBroker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const GITHUB_USERNAME = process.env.GITHUB_USERNAME || 'iiiikimii';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const GITHUB_WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || '';
const SYNC_INTERVAL_MS = Number(process.env.SYNC_INTERVAL_MS || 30000);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const sseBroker = new SseBroker({ heartbeatMs: 25000 });
sseBroker.start();

const githubService = new GitHubService({
  username: GITHUB_USERNAME,
  token: GITHUB_TOKEN,
  syncIntervalMs: SYNC_INTERVAL_MS,
  onUpdate: (payload) => {
    sseBroker.broadcast('github:update', payload);
  },
});

const app = createApp({
  githubService,
  sseBroker,
  webhookSecret: GITHUB_WEBHOOK_SECRET,
  corsOrigin: CORS_ORIGIN,
  frontendDistDir: path.join(rootDir, 'frontend', 'dist'),
  messagesFile: path.join(rootDir, 'backend', 'data', 'messages.json'),
});

const server = app.listen(PORT, () => {
  console.log(`Portfolio backend running on http://localhost:${PORT} (GitHub: @${GITHUB_USERNAME})`);
  githubService.startPolling();
});

function shutdown() {
  githubService.stopPolling();
  sseBroker.stop();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
