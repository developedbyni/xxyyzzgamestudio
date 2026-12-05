import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  buildGitHubFolderUrl,
  formatGameTitle,
  pickArtworkAssets,
  pickEntryHtmlFile,
  sanitizeFolderSegment,
  sanitizeRelativePath,
} from './src/lib/repoParser.ts';
import type { GameEntry, GameFile, GitHubConfig, RepoConfig } from './src/lib/types.ts';

const ROOT_DIR = process.cwd();
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

async function readDefaultConfig(): Promise<RepoConfig> {
  const fallback: RepoConfig = {
    source: 'local',
    gamesPath: 'games',
    github: {
      owner: '',
      repo: '',
      branch: 'main',
      gamesPath: 'games',
    },
  };

  try {
    const raw = await fs.readFile(path.join(ROOT_DIR, 'launcher.config.json'), 'utf8');
    const parsed = JSON.parse(raw) as Partial<RepoConfig>;
    fallback.source = parsed.source === 'github' ? 'github' : 'local';
    fallback.gamesPath = sanitizeRelativePath(parsed.gamesPath || 'games') || 'games';
    if (parsed.github) {
      fallback.github = {
        owner: String(parsed.github.owner || '').trim(),
        repo: String(parsed.github.repo || '').trim(),
        branch: String(parsed.github.branch || 'main').trim() || 'main',
        gamesPath: sanitizeRelativePath(parsed.github.gamesPath || 'games') || 'games',
      };
    }
  } catch {
    // Use default config if launcher.config.json is absent or malformed
  }

  const envOwner = process.env.GITHUB_OWNER?.trim();
  const envRepo = process.env.GITHUB_REPO?.trim();
  if (envOwner && envRepo) {
    fallback.source = 'github';
    fallback.github = {
      owner: envOwner,
      repo: envRepo,
      branch: process.env.GITHUB_BRANCH?.trim() || fallback.github.branch || 'main',
      gamesPath:
        sanitizeRelativePath(process.env.GITHUB_GAMES_PATH || fallback.github.gamesPath) ||
        'games',
    };
  }

  if (fallback.source === 'github' && (!fallback.github.owner || !fallback.github.repo)) {
    fallback.source = 'local';
  }

  return fallback;
}

function getGitHubHeaders(accept = 'application/vnd.github+json'): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'xxyyzzgamestudio',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

interface OptionalMetaJson {
  title?: string;
  description?: string;
  version?: string;
}

async function scanLocalGames(gamesPath: string): Promise<GameEntry[]> {
  const safeGamesPath = sanitizeRelativePath(gamesPath) || 'games';
  const gamesRoot = path.resolve(ROOT_DIR, safeGamesPath);

  if (!gamesRoot.startsWith(ROOT_DIR)) {
    throw new Error('Invalid games directory path.');
  }

  let dirEntries;
  try {
    dirEntries = await fs.readdir(gamesRoot, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return [];
    }
    throw err;
  }

  const folders = dirEntries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const games: GameEntry[] = [];

  for (const folder of folders) {
    const folderPath = path.join(gamesRoot, folder.name);
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    const fileEntries = entries.filter((e) => e.isFile() && !e.name.startsWith('.'));
    const filenames = fileEntries.map((e) => e.name);

    const entryFile = pickEntryHtmlFile(filenames);
    const { coverFile, bannerFile } = pickArtworkAssets(filenames);

    let meta: OptionalMetaJson = {};
    if (filenames.some((f) => f.toLowerCase() === 'meta.json')) {
      try {
        const metaRaw = await fs.readFile(path.join(folderPath, 'meta.json'), 'utf8');
        meta = JSON.parse(metaRaw) as OptionalMetaJson;
      } catch {
        // Ignore invalid optional meta.json
      }
    }

    const files: GameFile[] = [];
    let latestMtime = 0;
    let totalSize = 0;

    for (const fileEntry of fileEntries) {
      const stat = await fs.stat(path.join(folderPath, fileEntry.name));
      totalSize += stat.size;
      if (stat.mtimeMs > latestMtime) {
        latestMtime = stat.mtimeMs;
      }
      files.push({
        name: fileEntry.name,
        path: `${safeGamesPath}/${folder.name}/${fileEntry.name}`,
        size: stat.size,
        updatedAt: stat.mtime.toISOString(),
        isEntry: fileEntry.name === entryFile,
      });
    }

    files.sort((a, b) => {
      if (a.isEntry) return -1;
      if (b.isEntry) return 1;
      return a.name.localeCompare(b.name);
    });

    const encodedFolder = encodeURIComponent(folder.name);
    const basePlayPrefix = `/api/play/local/${encodedFolder}`;

    games.push({
      id: folder.name,
      folderName: folder.name,
      title: meta.title?.trim() || formatGameTitle(folder.name),
      description: meta.description?.trim() || null,
      version: meta.version?.trim() || null,
      entryFile,
      playUrl: entryFile ? `${basePlayPrefix}/${encodeURIComponent(entryFile)}` : null,
      coverUrl: coverFile ? `${basePlayPrefix}/${encodeURIComponent(coverFile)}` : null,
      bannerUrl: bannerFile ? `${basePlayPrefix}/${encodeURIComponent(bannerFile)}` : null,
      folderPath: `${safeGamesPath}/${folder.name}`,
      updatedAt: latestMtime ? new Date(latestMtime).toISOString() : null,
      fileCount: files.length,
      totalSize,
      files,
      githubUrl: null,
    });
  }

  return games;
}

interface GitHubContentItem {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  size?: number;
  download_url?: string | null;
}

async function scanGitHubGames(github: GitHubConfig): Promise<GameEntry[]> {
  const safePath = sanitizeRelativePath(github.gamesPath);
  if (!safePath) {
    throw new Error('Invalid games folder path.');
  }

  const encodedOwner = encodeURIComponent(github.owner);
  const encodedRepo = encodeURIComponent(github.repo);
  const encodedBranch = encodeURIComponent(github.branch || 'main');
  const encodedGamesPath = safePath
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');

  const rootUrl = `https://api.github.com/repos/${encodedOwner}/${encodedRepo}/contents/${encodedGamesPath}?ref=${encodedBranch}`;
  const rootRes = await fetch(rootUrl, {
    headers: getGitHubHeaders(),
    cache: 'no-store',
  });

  if (rootRes.status === 404) {
    throw new Error(
      `Could not find "${safePath}" in ${github.owner}/${github.repo} (branch "${github.branch}"). Check that the repository is public and the folder exists.`
    );
  }
  if (rootRes.status === 403) {
    throw new Error(
      'GitHub API rate limit reached or repository is private. Add a GITHUB_TOKEN environment variable or try again shortly.'
    );
  }
  if (!rootRes.ok) {
    throw new Error(`GitHub API responded with status ${rootRes.status}.`);
  }

  const rootItems = (await rootRes.json()) as GitHubContentItem[];
  if (!Array.isArray(rootItems)) {
    throw new Error(`"${safePath}" is a file, not a directory.`);
  }

  const folderItems = rootItems
    .filter((item) => item.type === 'dir' && !item.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const games = await Promise.all(
    folderItems.map(async (folder): Promise<GameEntry> => {
      const encodedFolder = encodeURIComponent(folder.name);
      const subUrl = `https://api.github.com/repos/${encodedOwner}/${encodedRepo}/contents/${encodedGamesPath}/${encodedFolder}?ref=${encodedBranch}`;
      const subRes = await fetch(subUrl, {
        headers: getGitHubHeaders(),
        cache: 'no-store',
      });

      const subItems: GitHubContentItem[] = subRes.ok ? ((await subRes.json()) as GitHubContentItem[]) : [];
      const fileItems = Array.isArray(subItems)
        ? subItems.filter((item) => item.type === 'file' && !item.name.startsWith('.'))
        : [];
      const filenames = fileItems.map((item) => item.name);

      const entryFile = pickEntryHtmlFile(filenames);
      const { coverFile, bannerFile } = pickArtworkAssets(filenames);

      let meta: OptionalMetaJson = {};
      const metaItem = fileItems.find((item) => item.name.toLowerCase() === 'meta.json');
      if (metaItem) {
        try {
          const metaUrl = `https://api.github.com/repos/${encodedOwner}/${encodedRepo}/contents/${encodedGamesPath}/${encodedFolder}/${encodeURIComponent(metaItem.name)}?ref=${encodedBranch}`;
          const metaRes = await fetch(metaUrl, {
            headers: getGitHubHeaders('application/vnd.github.raw+json'),
            cache: 'no-store',
          });
          if (metaRes.ok) {
            meta = (await metaRes.json()) as OptionalMetaJson;
          }
        } catch {
          // Ignore malformed meta.json
        }
      }

      const files: GameFile[] = fileItems
        .map((item) => ({
          name: item.name,
          path: item.path,
          size: item.size || 0,
          updatedAt: null,
          isEntry: item.name === entryFile,
        }))
        .sort((a, b) => {
          if (a.isEntry) return -1;
          if (b.isEntry) return 1;
          return a.name.localeCompare(b.name);
        });

      const totalSize = files.reduce((sum, f) => sum + f.size, 0);
      const playPrefix = `/api/play/github/${encodedOwner}/${encodedRepo}/${encodedBranch}/${encodedGamesPath}/${encodedFolder}`;

      return {
        id: folder.name,
        folderName: folder.name,
        title: meta.title?.trim() || formatGameTitle(folder.name),
        description: meta.description?.trim() || null,
        version: meta.version?.trim() || null,
        entryFile,
        playUrl: entryFile ? `${playPrefix}/${encodeURIComponent(entryFile)}` : null,
        coverUrl: coverFile ? `${playPrefix}/${encodeURIComponent(coverFile)}` : null,
        bannerUrl: bannerFile ? `${playPrefix}/${encodeURIComponent(bannerFile)}` : null,
        folderPath: `${safePath}/${folder.name}`,
        updatedAt: null,
        fileCount: files.length,
        totalSize,
        files,
        githubUrl: buildGitHubFolderUrl(github, folder.name),
      };
    })
  );

  return games;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/config', async (_req, res) => {
    const config = await readDefaultConfig();
    res.setHeader('Cache-Control', 'no-store');
    res.json(config);
  });

  app.get('/api/games', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const defaults = await readDefaultConfig();
      const requestedSource = req.query.source === 'github'
        ? 'github'
        : req.query.source === 'local'
          ? 'local'
          : defaults.source;

      if (requestedSource === 'github') {
        const owner = String(req.query.owner || defaults.github.owner || '').trim();
        const repo = String(req.query.repo || defaults.github.repo || '').trim();
        const branch = String(req.query.branch || defaults.github.branch || 'main').trim();
        const gamesPath = String(
          req.query.gamesPath || defaults.github.gamesPath || 'games'
        ).trim();

        if (!owner || !repo) {
          res.status(400).json({ error: 'GitHub owner and repository name are required.' });
          return;
        }

        const githubConfig: GitHubConfig = { owner, repo, branch, gamesPath };
        const games = await scanGitHubGames(githubConfig);
        res.json({
          source: 'github',
          gamesPath,
          github: githubConfig,
          syncedAt: new Date().toISOString(),
          games,
        });
        return;
      }

      const localGamesPath = String(req.query.gamesPath || defaults.gamesPath || 'games').trim();
      const games = await scanLocalGames(localGamesPath);
      res.json({
        source: 'local',
        gamesPath: sanitizeRelativePath(localGamesPath) || 'games',
        github: null,
        syncedAt: new Date().toISOString(),
        games,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load games.';
      res.status(502).json({ error: message });
    }
  });

  // Serve local game files live with zero caching so HTML edits reflect immediately
  app.get('/api/play/local/:folder', async (req, res) => {
    const folder = sanitizeFolderSegment(req.params.folder);
    if (!folder) {
      res.status(400).send('Invalid game folder.');
      return;
    }
    const defaults = await readDefaultConfig();
    const gamesRoot = path.resolve(ROOT_DIR, defaults.gamesPath || 'games');
    const folderAbs = path.resolve(gamesRoot, folder);

    if (!folderAbs.startsWith(gamesRoot + path.sep)) {
      res.status(403).send('Forbidden path.');
      return;
    }

    try {
      const entries = await fs.readdir(folderAbs, { withFileTypes: true });
      const entryFile = pickEntryHtmlFile(entries.filter((e) => e.isFile()).map((e) => e.name));
      if (!entryFile) {
        res.status(404).send('No HTML file found inside this game folder.');
        return;
      }
      res.redirect(302, `/api/play/local/${encodeURIComponent(folder)}/${encodeURIComponent(entryFile)}`);
    } catch {
      res.status(404).send('Game folder not found.');
    }
  });

  app.get('/api/play/local/:folder/*', async (req, res) => {
    const folder = sanitizeFolderSegment(req.params.folder);
    const rawRest = (req.params as Record<string, string>)[0] || '';
    const safeRest = sanitizeRelativePath(rawRest);

    if (!folder || !safeRest) {
      res.status(400).send('Invalid file path.');
      return;
    }

    const defaults = await readDefaultConfig();
    const gamesRoot = path.resolve(ROOT_DIR, defaults.gamesPath || 'games');
    const fileAbs = path.resolve(gamesRoot, folder, safeRest);

    if (!fileAbs.startsWith(gamesRoot + path.sep)) {
      res.status(403).send('Forbidden path.');
      return;
    }

    try {
      const data = await fs.readFile(fileAbs);
      res.setHeader('Content-Type', getMimeType(fileAbs));
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(data);
    } catch {
      res.status(404).send('File not found.');
    }
  });

  // Serve GitHub game files live via GitHub Contents raw API (instant updates on commit)
  app.get('/api/play/github/:owner/:repo/:branch/*', async (req, res) => {
    const owner = req.params.owner?.trim();
    const repo = req.params.repo?.trim();
    const branch = req.params.branch?.trim();
    const rawRest = (req.params as Record<string, string>)[0] || '';
    const safeRest = sanitizeRelativePath(rawRest);

    if (
      !owner ||
      !repo ||
      !branch ||
      !safeRest ||
      !/^[A-Za-z0-9_.-]+$/.test(owner) ||
      !/^[A-Za-z0-9_.-]+$/.test(repo)
    ) {
      res.status(400).send('Invalid GitHub file path.');
      return;
    }

    const encodedPath = safeRest
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;

    try {
      let upstream = await fetch(apiUrl, {
        headers: getGitHubHeaders('application/vnd.github.raw+json'),
        cache: 'no-store',
      });

      if (upstream.status === 403) {
        const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${encodedPath}?t=${Date.now()}`;
        upstream = await fetch(rawUrl, { cache: 'no-store' });
      }

      if (!upstream.ok) {
        res.status(upstream.status).send('Could not load file from GitHub.');
        return;
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', getMimeType(safeRest));
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(buffer);
    } catch {
      res.status(502).send('Failed to fetch file from GitHub.');
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vault Launcher running on http://localhost:${PORT}`);
  });
}

startServer();
