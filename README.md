# Kimi Bashori — Full-Stack Developer Portfolio

Website portofolio modern berbasis CV (`cv kimi.pdf`) dengan **React.js** di `frontend/` dan **Node.js / Express** di `backend/`, terintegrasi secara **real-time** dengan GitHub (`@iiiikimii`) menggunakan **Server-Sent Events (SSE)**, **GitHub Webhooks**, dan background sync berbasis **ETag**.

---

## Struktur Folder

```text
porto kimi/
├── frontend/                 # React.js + Vite (UI Portofolio)
│   ├── src/
│   │   ├── components/       # Navbar, HeroBento, AboutTimeline, AppsShowcase, RepoModal, SkillsMatrix, ContactSection
│   │   ├── data/             # Data CV & metadata aplikasi unggulan
│   │   ├── hooks/            # Real-time SSE + GitHub hook & Dark/Light theme hook
│   │   └── styles/           # Design tokens & stylesheet
│   └── package.json
├── backend/                  # Node.js + Express (API, SSE Stream, GitHub Webhook)
│   ├── src/
│   │   ├── data/             # Enrichment data CV -> repo GitHub
│   │   ├── services/         # githubService.js (ETag sync) & sseBroker.js (SSE realtime)
│   │   ├── app.js            # Express routes & production static serving
│   │   └── index.js          # Entry point server
│   ├── test/                 # Unit & integration tests (node --test)
│   └── package.json
├── .github/workflows/        # CI/CD otomatis (test, build, deploy GitHub Pages)
├── render.yaml               # Config deploy full-stack otomatis via GitHub -> Render
├── .env.example              # Template konfigurasi environment (opsional)
└── package.json              # Script utama untuk menjalankan semuanya dengan mudah
```

---

## Panduan Langkah Awal Sampai Run

### 0. Prasyarat (Wajib Terinstall)
Pastikan di komputer Anda sudah terinstall:
- **Node.js v20+** (disarankan v22 LTS) → cek dengan `node -v`
- **npm** (otomatis ikut Node.js) → cek dengan `npm -v`
- **Git** → cek dengan `git --version`

---

### 1. Clone Repository (Lewati jika folder sudah ada)
```bash
git clone https://github.com/iiiikimii/web-porto.git
cd web-porto
```

---

### 2. Install Semua Dependency (Sekali Jalan)
Jalankan perintah ini di folder root (`web-porto` / `porto kimi`):
```bash
npm run setup
```
Perintah ini otomatis meng-install dependency untuk **root**, **`backend/`**, dan **`frontend/`**.

---

### 3. Konfigurasi `.env` (Opsional)
Aplikasi **langsung bisa berjalan tanpa file `.env`** (secara default memakai port `5000` dan username GitHub `iiiikimii`).  
Namun jika ingin menaikkan limit GitHub API dari 60/jam menjadi 5.000/jam atau memakai Webhook Secret:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **Mac / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```
Lalu edit `.env` sesuai kebutuhan (`GITHUB_TOKEN`, `GITHUB_WEBHOOK_SECRET`, dll).

---

### 4. Menjalankan Aplikasi (Mode Development)
Untuk menjalankan **Backend (`http://localhost:5000`)** dan **Frontend (`http://localhost:5173`)** sekaligus dalam 1 terminal:
```bash
npm run dev
```
Setelah muncul log server berjalan, buka browser ke:
👉 **http://localhost:5173**

#### Jika ingin menjalankan terpisah (2 terminal):
- **Terminal 1 (Backend saja):**
  ```bash
  npm run backend
  ```
- **Terminal 2 (Frontend saja):**
  ```bash
  npm run frontend
  ```

---

### 5. Menjalankan Test & Build Production (Lokal)
1. **Jalankan test backend:**
   ```bash
   npm test
   ```
2. **Build frontend menjadi file produksi (`frontend/dist`):**
   ```bash
   npm run build
   ```
3. **Jalankan mode production (Backend melayani API + Frontend sekaligus di port `5000`):**
   ```bash
   npm start
   ```
   Lalu buka 👉 **http://localhost:5000**

---

## Ringkasan Perintah Cepat

| Perintah | Fungsi |
|---|---|
| `npm run setup` | Install semua package (root, `backend`, `frontend`) |
| `npm run dev` | Jalankan `backend` + `frontend` bersamaan (hot reload) |
| `npm run backend` | Jalankan backend Express saja (`http://localhost:5000`) |
| `npm run frontend` | Jalankan frontend React Vite saja (`http://localhost:5173`) |
| `npm test` | Jalankan automated test backend |
| `npm run build` | Build frontend React untuk production |
| `npm start` | Jalankan server production full-stack (`http://localhost:5000`) |

---

## Deploy via GitHub (Real-Time Update)

### Opsi A: Full-Stack via Render (Direkomendasikan — Backend + Frontend + SSE + Webhook)
1. Push repository ini ke GitHub (`iiiikimii/web-porto`).
2. Login ke [Render](https://render.com) → **New +** → **Blueprint** → pilih repo `iiiikimii/web-porto`.
3. Render otomatis membaca [`render.yaml`](render.yaml), menjalankan `npm run setup && npm run build`, lalu menjalankan `npm start`. Setiap kali Anda `git push`, website ikut ter-deploy ulang otomatis.
4. *(Opsional untuk update instan saat ada commit di repo lain)* Buka repo GitHub Anda → **Settings → Webhooks → Add webhook**:
   - **Payload URL**: `https://<nama-app-render>.onrender.com/api/github/webhook`
   - **Content type**: `application/json`
   - **Secret**: isi sesuai `GITHUB_WEBHOOK_SECRET` di dashboard Render
   - **Events**: pilih **Just the push event** (atau tambahkan `Repositories`).

### Opsi B: GitHub Pages (Frontend Statis + Fallback Direct GitHub API)
1. Workflow [`.github/workflows/ci-and-pages.yml`](.github/workflows/ci-and-pages.yml) otomatis menjalankan `npm test` dan `npm run build` setiap ada push ke `main`.
2. Di GitHub repo, buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Jika Anda men-deploy backend di Render, tambahkan variable `VITE_API_URL` (berisi URL backend Render) di **Settings → Secrets and variables → Actions → Variables**. Jika dikosongkan, frontend tetap tampil real-time dengan fallback langsung ke GitHub REST API.
