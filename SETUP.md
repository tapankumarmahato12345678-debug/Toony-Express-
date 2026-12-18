# Toony Express — Setup & Architecture Guide

## Overview
Toony Express is a full-stack AI-powered Hindi Story Creation Studio built with:
- **Frontend**: React 19, TypeScript, Tailwind CSS, React Router, Vite
- **Backend**: Express + Node.js (`node:sqlite` built-in SQLite persistence)
- **AI Engine**: Modular server-side AI providers (Google Gemini, OpenAI-compatible APIs, and offline Hindi Story Demonstration Mode)

## Quick Start
1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Optional: Configure AI credentials on the server side by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Or configure your Gemini / OpenAI-compatible API key directly in the app under **Settings** (keys are stored strictly server-side in SQLite and never sent to the frontend).
3. Run in development mode (Vite frontend + Express API):
   ```bash
   pnpm dev
   ```
4. Build and run in production mode (single server on port `4000`):
   ```bash
   pnpm build
   pnpm start
   ```

## Database Persistence
All projects, blueprints, part plans, script drafts, 12-point script audits, generated topics, and server settings persist in `./data/toony-express.db` (configurable via `DB_PATH`).
