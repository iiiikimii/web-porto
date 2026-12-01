# Kimi Bashori — Full-Stack Developer Portfolio

Modern, dark-first portfolio built from `cv kimi.pdf` using **React.js** (Vite) on the frontend and **Node.js / Express** on the backend, integrated in real time with **GitHub (`@iiiikimii`)** via **Server-Sent Events (SSE)**, **GitHub Webhooks**, and **ETag-cached background sync**.

## Features

- **CV-Grounded Profile & Timeline**: Education at Gunadarma University (S1 Informatics), Project Management roles at SMPIT/SDIT At Taufiq, Multi-Sector IDX Stock Forecasting (`Prediksi_Saham`), IoT RFID Attendance (`RFIDxIoT`), and PT. Selawe Labs automation work (`frontend-bot`).
- **Real-Time GitHub Integration (`@iiiikimii`)**:
  - Live SSE stream (`/api/stream`) notifies open browsers immediately when repositories or commits change.
  - Official GitHub Webhook endpoint (`POST /api/github/webhook`) with `X-Hub-Signature-256` HMAC verification for instant push updates.
  - ETag conditional polling (`If-None-Match`) so unmodified checks do not exhaust GitHub's unauthenticated rate limit.
  - Interactive repository explorer with search, language filter, sort, live activity feed, and commit/README modal.
- **Dark / Light Mode** with persistent theme preference.
- **Contact Form** backed by `POST /api/contact` (with automatic `mailto:` fallback when deployed statically).

## Local Development

1. Copy environment variables (optional for higher GitHub API limits):
   ```bash
   cp .env.example .env
   ```
2. Start both the Node.js API (`http://localhost:5000`) and React dev server (`http://localhost:5173`):
   ```bash
   npm run dev
   ```
3. Run backend tests:
   ```bash
   npm test
   ```
4. Build and run full-stack production server locally:
   ```bash
   npm run build
   npm start
   ```

## Deploying via GitHub

### Option A: Full-Stack Auto-Deploy via GitHub -> Render (Recommended)
1. Push this repository to GitHub (`git init`, `git add .`, `git commit -m "Initial portfolio"`, `git push`).
2. Create a new **Blueprint** on [Render](https://render.com) connected to your GitHub repo — `render.yaml` configures the Node.js backend + built React frontend automatically and enables `autoDeploy` on every `git push`.
3. *(Optional, for instant push updates)* Add a GitHub Webhook on your repositories (or set `GITHUB_TOKEN` in Render env vars):
   - **Payload URL**: `https://<your-render-app>.onrender.com/api/github/webhook`
   - **Content type**: `application/json`
   - **Secret**: value of `GITHUB_WEBHOOK_SECRET` from Render
   - **Events**: Just the `push` event (or `Push`, `Repository`, `Release`).

### Option B: GitHub Pages (Frontend) + Separate Node.js Backend
- `.github/workflows/ci-and-pages.yml` automatically runs tests, builds `client/dist`, and deploys to GitHub Pages on push.
- Set repository variable `VITE_API_URL` to your Render/Railway backend URL if connecting to the Node.js SSE backend; if left unset, the React frontend automatically falls back to direct GitHub REST API polling.
