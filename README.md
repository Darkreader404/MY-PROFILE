# Geo — Full-Stack JavaScript Developer Portfolio

A custom, interactive terminal-inspired developer profile built end-to-end in modern **JavaScript (ESM)** using **React 19**, **Vite**, **Node.js**, and **Express**.

## Stack & Features

- **Frontend (`client/`)**: React 19, Vite, Lucide icons, and modern CSS (`light-dark()`, native `<dialog closedby="any">`, CSS Grid, `prefers-reduced-motion`, accessible landmarks & keyboard navigation).
- **Interactive Shell (`geo-sh`)**: Working hero terminal supporting `whoami`, `neofetch`, `ls projects`, `open <slug>`, `skills [category]`, `git log`, `api health`, `theme <dark|light|system>`, command history (`↑`/`↓`), and `Tab` autocomplete.
- **Backend (`server/`)**: Node.js + Express REST API (`/api/health`, `/api/bundle`, `/api/profile`, `/api/projects`, `/api/projects/:slug`, `/api/skills`, `/api/experience`) with `helmet`, `cors`, `compression`, and automatic hot-reloading when `server/data/profile.json` is edited.

## Quick Start

Use **Node.js 24** (or Node.js 22.13+ within the 22.x release line) and npm. Run these commands from the repository root, not from `client/` or `server/`.

```bash
# Install exact workspace dependencies from package-lock.json
npm ci

# Start both the Node.js API (:3001) and React Vite dev server (:5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

## Production Build

```bash
npm run build
npm start
```

Express serves both `/api/*` and the compiled React bundle from `client/dist` at `http://127.0.0.1:3001`.

## Customizing Your Profile

Edit [`server/data/profile.json`](server/data/profile.json) to update:
- `identity` (name, handle, role, headline, location, bio summary, links)
- `highlights`
- `skills`
- `projects`
- `experience`

Changes to `server/data/profile.json` are detected automatically by the Node.js API on the next request—no server restart required.

## Verification

```bash
npm test
npm run lint
npm run build
```
