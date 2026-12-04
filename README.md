# xxyyzzgamestudio

Web storefront and browser game launcher for my games. Hosted live at [xxyyzzgamestudio.developedbyni.workers.dev](https://xxyyzzgamestudio.developedbyni.workers.dev).

Drop a game folder into `games/` and it gets picked up automatically, no manual manifest or database needed.

## Stack

React 19, TypeScript, Vite, Tailwind CSS, Express (for local dev), Cloudflare Workers (for hosting).

## Adding a game

Create a folder inside `games/`:

```text
games/
  YourGame/
    index.html    # required
    cover.jpg     # optional
    banner.jpg    # optional
    meta.json     # optional: {"description": "...", "version": "1.0.0"}
```

Push to `main` and the live storefront picks it up on the next sync.

## Running locally

Needs Node.js 20+.

```bash
npm install
cp .env.example .env
npm run dev
```

Runs on `http://localhost:3000`.

Production build:

```bash
npm run build
npm run start
```

## Config

Set defaults in `launcher.config.json` or `.env`:

- `PORT` (default `3000`)
- `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GITHUB_GAMES_PATH`
- `GITHUB_TOKEN` (optional, for private repos or higher rate limits)
