import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGitHubFolderUrl,
  filterGames,
  formatBytes,
  generateLauncherConfigJson,
  parseGitHubRepoInput,
  pickArtworkAssets,
  pickEntryHtmlFile,
  sanitizeFolderSegment,
  sanitizeRelativePath,
  validateGitHubForm,
} from './repoParser';
import type { GameEntry } from './types';

test('parseGitHubRepoInput handles owner/repo and full URLs', () => {
  assert.deepEqual(parseGitHubRepoInput('studio/my-games'), {
    owner: 'studio',
    repo: 'my-games',
  });

  assert.deepEqual(parseGitHubRepoInput('https://github.com/studio/my-games.git/'), {
    owner: 'studio',
    repo: 'my-games',
  });

  assert.deepEqual(
    parseGitHubRepoInput('https://github.com/studio/my-games/tree/dev/arcade/games'),
    {
      owner: 'studio',
      repo: 'my-games',
      branch: 'dev',
      gamesPath: 'arcade/games',
    }
  );

  assert.equal(parseGitHubRepoInput(''), null);
  assert.equal(parseGitHubRepoInput('just-a-word'), null);
  assert.equal(parseGitHubRepoInput('bad owner/repo'), null);
});

test('validateGitHubForm returns field errors for empty or invalid inputs', () => {
  const emptyResult = validateGitHubForm({ repoInput: '', branch: '', gamesPath: '' });
  assert.equal(emptyResult.parsed, null);
  assert.ok(emptyResult.errors.repoInput);
  assert.ok(emptyResult.errors.branch);
  assert.ok(emptyResult.errors.gamesPath);

  const traversalResult = validateGitHubForm({
    repoInput: 'user/repo',
    branch: 'main',
    gamesPath: '../secrets',
  });
  assert.equal(traversalResult.parsed, null);
  assert.ok(traversalResult.errors.gamesPath);

  const validResult = validateGitHubForm({
    repoInput: 'https://github.com/acme/vault-games',
    branch: 'main',
    gamesPath: 'games',
  });
  assert.deepEqual(validResult.errors, {});
  assert.deepEqual(validResult.parsed, {
    owner: 'acme',
    repo: 'vault-games',
    branch: 'main',
    gamesPath: 'games',
  });
});

test('pickEntryHtmlFile prioritizes index.html then falls back alphabetically', () => {
  assert.equal(pickEntryHtmlFile(['notes.txt', 'game.html', 'index.html']), 'index.html');
  assert.equal(pickEntryHtmlFile(['INDEX.HTML', 'alt.html']), 'INDEX.HTML');
  assert.equal(pickEntryHtmlFile(['zeta.html', 'alpha.html', 'style.css']), 'alpha.html');
  assert.equal(pickEntryHtmlFile(['readme.md', 'cover.png']), null);
});

test('pickArtworkAssets detects cover and banner files', () => {
  assert.deepEqual(pickArtworkAssets(['index.html', 'cover.jpg', 'banner.png']), {
    coverFile: 'cover.jpg',
    bannerFile: 'banner.png',
  });
  assert.deepEqual(pickArtworkAssets(['index.html', 'poster.webp']), {
    coverFile: 'poster.webp',
    bannerFile: 'poster.webp',
  });
  assert.deepEqual(pickArtworkAssets(['index.html']), {
    coverFile: null,
    bannerFile: null,
  });
});

test('path sanitizers reject traversal attempts', () => {
  assert.equal(sanitizeRelativePath('games'), 'games');
  assert.equal(sanitizeRelativePath('/games/sub/'), 'games/sub');
  assert.equal(sanitizeRelativePath('../etc'), null);
  assert.equal(sanitizeRelativePath('games/../other'), null);
  assert.equal(sanitizeFolderSegment('Helldrip'), 'Helldrip');
  assert.equal(sanitizeFolderSegment('My New Game'), 'My New Game');
  assert.equal(sanitizeFolderSegment('..'), null);
  assert.equal(sanitizeFolderSegment('a/b'), null);
});

test('formatBytes, filterGames, buildGitHubFolderUrl, and config generator work cleanly', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(1024 * 1024 * 1.5), '1.5 MB');

  const sampleGames: GameEntry[] = [
    {
      id: 'Helldrip',
      folderName: 'Helldrip',
      title: 'Helldrip',
      description: 'In development',
      version: null,
      entryFile: 'index.html',
      playUrl: '/api/play/local/Helldrip/index.html',
      coverUrl: null,
      bannerUrl: null,
      folderPath: 'games/Helldrip',
      updatedAt: null,
      fileCount: 1,
      totalSize: 1024,
      files: [],
      githubUrl: null,
    },
  ];

  assert.equal(filterGames(sampleGames, '').length, 1);
  assert.equal(filterGames(sampleGames, 'hell').length, 1);
  assert.equal(filterGames(sampleGames, 'nonexistent').length, 0);

  assert.equal(
    buildGitHubFolderUrl(
      { owner: 'acme', repo: 'launcher', branch: 'main', gamesPath: 'games' },
      'Helldrip'
    ),
    'https://github.com/acme/launcher/tree/main/games/Helldrip'
  );

  const json = generateLauncherConfigJson({
    source: 'github',
    gamesPath: 'games',
    github: { owner: 'acme', repo: 'launcher', branch: 'main', gamesPath: 'games' },
  });
  const parsed = JSON.parse(json);
  assert.equal(parsed.source, 'github');
  assert.equal(parsed.github.owner, 'acme');
});
