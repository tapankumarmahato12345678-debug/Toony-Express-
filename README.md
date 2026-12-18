# Toony Express — AI Powered Hindi Story Creation Studio

Full-stack AI-powered Hindi animated story creation studio with connected 10-page workflow, server-side Gemini / OpenAI-compatible AI engine (+ offline Demonstration Mode), and persistent SQLite (`node:sqlite`) storage.

## Tech Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS, Vite, React Router
- **Backend:** Express 4 + Node.js (`>=22.18.0`, native TypeScript + `node:sqlite`)
- **Database:** SQLite (`DB_PATH=./data/toony-express.db`, WAL mode)
- **Export:** UTF-8 `.txt`, Print view, and Devanagari-preserved A4 `.pdf`

## Local Development
```bash
pnpm install
cp .env.example .env   # optional: add GEMINI_API_KEY or OPENAI_API_KEY
pnpm dev               # starts Express API (:4000) + Vite (:5173)
```

## Full-Stack Production Deployment (With Persistent SQLite)
> **Note:** Static hosts like GitHub Pages cannot run the Express API, SQLite database, or server-side AI keys. Deploy this repository with Docker + a persistent `/data` volume on Render, Railway, or Fly.io using the included configs.

### Option 1: Render (`render.yaml`)
1. Open [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Blueprint**.
2. Connect this GitHub repository (`Toony-Express-`).
3. Render automatically reads `render.yaml` (Docker runtime, `/data` persistent disk, `/api/health` check, HTTPS).
4. Optional: Set `GEMINI_API_KEY` or `OPENAI_API_KEY` in Environment Variables (or configure later in `/settings`).

### Option 2: Railway (`railway.json`)
1. Open [Railway](https://railway.com/) -> **New Project** -> **Deploy from GitHub repo**.
2. Attach a persistent **Volume** mounted at `/data`.
3. Set environment variables: `NODE_ENV=production`, `PORT=4000`, `DB_PATH=/data/toony-express.db`, `AI_PROVIDER=demo` (or `gemini`/`openai`).

### Option 3: Fly.io (`fly.toml`)
```bash
fly launch --no-deploy
fly volumes create toony_data --region bom --size 1
fly deploy
```
