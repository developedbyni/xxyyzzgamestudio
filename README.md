# xxyyzzgamestudio

Storefront and browser launcher for my indie web games. Play live at [xxyyzzgamestudio.developedbyni.workers.dev](https://xxyyzzgamestudio.developedbyni.workers.dev).

Currently hosting **Helldrip** (`games/Helldrip/`), a single-file retro pixel FPS with 4 playable classes (Demon, Vampire, Oni, Djinn) and 3 modes (Survival, Defense, Escort). Games are bundled as single-file HTML builds inside `games/` so adding or updating one needs no build step or database.

## How it works

Drop any browser game folder into `games/` and the launcher picks it up automatically with no database or manual manifest:

```text
games/
  YourGame/
    index.html    # required
    cover.jpg     # optional
    banner.jpg    # optional
    meta.json     # optional: {"description": "...", "version": "1.0.0"}
```

Push to `main` and the live storefront syncs directly from GitHub (or falls back to the local `games/` folder when running offline).

## Stack

React 19, TypeScript, Vite, Tailwind CSS, Express (local dev server), Cloudflare Workers (hosting).

## Running locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env
npm run dev
```

Opens at `http://localhost:3000`.

Tests and production build:

```bash
npm run lint
npm test
npm run build
```

## Config

Defaults live in `launcher.config.json` and can be overridden via `.env`:

- `PORT` (default `3000`)
- `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GITHUB_GAMES_PATH`
- `GITHUB_TOKEN` (optional, for private repos or higher GitHub API rate limits)
