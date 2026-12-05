# Kimi Bashori — Rust + React Developer Portfolio

Website portofolio & interactive CV berbasis **Rust** (`rust_engine/`, `api/*.rs`, `backend/`) dan **React.js** (`frontend/`), diperkaya dengan data dari [`iiiikimii/iiiikimii`](https://github.com/iiiikimii/iiiikimii) dan dikonfigurasi khusus untuk **deploy di Vercel**.

---

## Struktur Folder

```text
porto kimi/
├── rust_engine/              # Core Rust library (models, CV & flagship metadata, GitHub client)
├── api/                      # Vercel Rust Serverless Functions (/api/health, portfolio, repo, sync, contact)
├── backend/                  # Local Rust Axum server + SSE untuk development (http://localhost:5000)
├── frontend/                 # React.js + Vite UI Portofolio
├── Cargo.toml                # Konfigurasi Rust workspace & dependencies (reqwest rustls, tokio, axum, vercel_runtime)
├── vercel.json               # Konfigurasi deploy Vercel (Vite + Rust Serverless + rewrites)
├── .env.example              # Template environment variables (opsional)
└── package.json              # Script utama (setup, dev, test, build)
```

---

## Panduan Langkah Awal Sampai Run (Lokal)

### 0. Prasyarat
- **Rust & Cargo** (`rustc` / `cargo` via [rustup.rs](https://rustup.rs)) → cek `cargo --version`
- **Node.js v20+** & **npm** → cek `node -v`

### 1. Install Dependency Frontend
```bash
npm run setup
```
*(Dependency Rust akan otomatis di-download oleh `cargo` saat pertama kali dijalankan.)*

### 2. Konfigurasi `.env` (Opsional)
```powershell
Copy-Item .env.example .env
```
Isi `GITHUB_TOKEN` (opsional) jika ingin menaikkan limit GitHub API dari `60/jam` menjadi `5.000/jam`.

### 3. Jalankan Rust Backend + React Frontend
```bash
npm run dev
```
- **Frontend (React Vite)**: http://localhost:5173
- **Backend (Rust Axum + SSE)**: http://localhost:5000

Atau jalankan terpisah:
- `npm run backend` (Rust server saja)
- `npm run frontend` (React Vite saja)

### 4. Test & Build
```bash
npm test      # Menjalankan cargo test
npm run build # Build frontend ke frontend/dist
```

---

## Deploy ke Vercel

1. Push repository ke GitHub (`iiiikimii/web-porto`).
2. Buka [Vercel](https://vercel.com) → **Add New Project** → Import `iiiikimii/web-porto`.
3. Vercel otomatis membaca [`vercel.json`](vercel.json):
   - **Frontend**: `npm run build` → `frontend/dist`
   - **Backend**: Semua file di `api/*.rs` dikompilasi oleh Vercel Rust Runtime (`vercel-rust`) menjadi Serverless Functions.
4. *(Opsional)* Tambahkan Environment Variable `GITHUB_TOKEN` di **Vercel Project Settings → Environment Variables** agar endpoint `/api/portfolio` dan `/api/repo` selalu mendapat kuota 5.000 req/jam.
