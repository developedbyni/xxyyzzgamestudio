import type { GameEntry, GitHubConfig, RepoConfig } from './types';

export interface ParsedGitHubInput {
  owner: string;
  repo: string;
  branch?: string;
  gamesPath?: string;
}

export interface RepoValidationErrors {
  repoInput?: string;
  branch?: string;
  gamesPath?: string;
}

const VALID_GITHUB_SEGMENT = /^[A-Za-z0-9_.-]+$/;
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

export function parseGitHubRepoInput(raw: string): ParsedGitHubInput | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  let normalized = trimmed
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^(www\.)?github\.com\//i, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');

  const parts = normalized.split('/').filter(Boolean);
  if (parts.length < 2) {
    return null;
  }

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');

  if (!VALID_GITHUB_SEGMENT.test(owner) || !VALID_GITHUB_SEGMENT.test(repo)) {
    return null;
  }

  const result: ParsedGitHubInput = { owner, repo };

  if (parts[2] === 'tree' && parts[3]) {
    result.branch = parts[3];
    if (parts.length > 4) {
      result.gamesPath = parts.slice(4).join('/');
    }
  }

  return result;
}

export function sanitizeRelativePath(rawPath: string): string | null {
  const cleaned = rawPath.trim().replace(/^\/+/, '').replace(/\/+$/, '');
  if (!cleaned) {
    return null;
  }
  if (cleaned.includes('\0') || cleaned.includes('\\')) {
    return null;
  }
  const segments = cleaned.split('/');
  for (const segment of segments) {
    if (!segment || segment === '.' || segment === '..') {
      return null;
    }
  }
  return segments.join('/');
}

export function sanitizeFolderSegment(segment: string): string | null {
  const trimmed = segment.trim();
  if (
    !trimmed ||
    trimmed === '.' ||
    trimmed === '..' ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('\0')
  ) {
    return null;
  }
  return trimmed;
}

export function validateGitHubForm(input: {
  repoInput: string;
  branch: string;
  gamesPath: string;
}): { errors: RepoValidationErrors; parsed: GitHubConfig | null } {
  const errors: RepoValidationErrors = {};
  const parsedRepo = parseGitHubRepoInput(input.repoInput);

  if (!input.repoInput.trim()) {
    errors.repoInput = 'Enter a GitHub repository (owner/repo or full URL).';
  } else if (!parsedRepo) {
    errors.repoInput = 'Use the format owner/repo or https://github.com/owner/repo.';
  }

  const branchValue = input.branch.trim() || parsedRepo?.branch || '';
  if (!branchValue) {
    errors.branch = 'Enter a branch name such as main.';
  } else if (/[\s\\]/.test(branchValue) || branchValue.includes('..')) {
    errors.branch = 'Branch name contains invalid characters.';
  }

  const rawGamesPath = input.gamesPath.trim() || parsedRepo?.gamesPath || '';
  const safePath = sanitizeRelativePath(rawGamesPath);
  if (!rawGamesPath) {
    errors.gamesPath = 'Enter the games folder path (e.g. games).';
  } else if (!safePath) {
    errors.gamesPath = 'Folder path must be a valid relative path without "..".';
  }

  if (Object.keys(errors).length > 0 || !parsedRepo || !safePath) {
    return { errors, parsed: null };
  }

  return {
    errors: {},
    parsed: {
      owner: parsedRepo.owner,
      repo: parsedRepo.repo,
      branch: branchValue,
      gamesPath: safePath,
    },
  };
}

export function pickEntryHtmlFile(filenames: string[]): string | null {
  const htmlFiles = filenames.filter((name) => /\.(html|htm)$/i.test(name));
  if (htmlFiles.length === 0) {
    return null;
  }

  const exactIndex = htmlFiles.find((name) => name.toLowerCase() === 'index.html');
  if (exactIndex) {
    return exactIndex;
  }

  const htmIndex = htmlFiles.find((name) => name.toLowerCase() === 'index.htm');
  if (htmIndex) {
    return htmIndex;
  }

  return [...htmlFiles].sort((a, b) => a.localeCompare(b))[0];
}

export function pickArtworkAssets(filenames: string[]): {
  coverFile: string | null;
  bannerFile: string | null;
} {
  const images = filenames.filter((name) => {
    const dot = name.lastIndexOf('.');
    if (dot === -1) return false;
    return IMAGE_EXTENSIONS.has(name.slice(dot).toLowerCase());
  });

  const findByStem = (stems: string[]): string | null => {
    for (const stem of stems) {
      const match = images.find((name) => {
        const base = name.slice(0, name.lastIndexOf('.')).toLowerCase();
        return base === stem;
      });
      if (match) return match;
    }
    return null;
  };

  const coverFile = findByStem(['cover', 'poster', 'boxart', 'art', 'thumb']);
  const bannerFile = findByStem(['banner', 'hero', 'backdrop', 'header']) ?? coverFile;

  return { coverFile, bannerFile };
}

export function formatGameTitle(folderName: string): string {
  return folderName.trim() || 'Untitled Game';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function formatRelativeDate(iso: string | null): string {
  if (!iso) return 'Live from repo';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Live from repo';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function filterGames(games: GameEntry[], query: string): GameEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return games;
  return games.filter(
    (game) =>
      game.title.toLowerCase().includes(normalized) ||
      game.folderName.toLowerCase().includes(normalized) ||
      (game.description?.toLowerCase().includes(normalized) ?? false)
  );
}

export function buildGitHubFolderUrl(github: GitHubConfig | null, folderName: string): string | null {
  if (!github || !github.owner || !github.repo) return null;
  const branch = encodeURIComponent(github.branch || 'main');
  const encodedPath = [...github.gamesPath.split('/'), folderName]
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `https://github.com/${encodeURIComponent(github.owner)}/${encodeURIComponent(github.repo)}/tree/${branch}/${encodedPath}`;
}

export function generateLauncherConfigJson(config: RepoConfig): string {
  return JSON.stringify(
    {
      source: config.source,
      gamesPath: config.gamesPath || 'games',
      github: {
        owner: config.github.owner,
        repo: config.github.repo,
        branch: config.github.branch || 'main',
        gamesPath: config.github.gamesPath || 'games',
      },
    },
    null,
    2
  );
}
