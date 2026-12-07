import defaults from '../../launcher.config.json';
import type { GameEntry } from './types';

const { owner, repo, branch, gamesPath } = defaults.github;
export const repository = `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

export function repositoryLink(
  action: 'tree' | 'edit' | 'upload' | 'new',
  path: string,
  filename = '',
) {
  const parent = `${repository}/${action}/${encodeURIComponent(branch)}/${encodePath(path)}`;
  return filename ? parent + '?' + new URLSearchParams({ filename }).toString() : parent;
}

export const libraryFolder = repositoryLink('tree', gamesPath);
export const gameDetailLink = (game: GameEntry) => '#game/' + encodeURIComponent(game.id);
export const isHelldrip = (game: GameEntry) => game.folderName.toLowerCase() === 'helldrip';
export const helldripRepo = 'https://github.com/developedbyni/helldrip';
export const helldripSite = 'https://developedbyni.github.io/helldrip/';
export function descriptionFor(game: GameEntry) {
  return (
    game.description ||
    (isHelldrip(game)
      ? 'When heaven fell into hell. Retro pixel-art FPS with 4 classes and 3 modes.'
      : '')
  );
}
