import { useState } from 'react';
import {
  Code2,
  ExternalLink,
  FilePenLine,
  FolderGit2,
  FolderOpen,
  GitBranch,
  ImagePlus,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import type { GameEntry, RepoSourceMode } from '../lib/types';
import defaults from '../../launcher.config.json';
import { libraryFolder, repositoryLink } from '../lib/studio';
import { sanitizeFolderSegment } from '../lib/repoParser';
import { GameArtwork } from './GameArtwork';

interface Props {
  games: GameEntry[];
  preference: RepoSourceMode;
  actualSource: RepoSourceMode | null;
  busy: boolean;
  onSource: (source: RepoSourceMode) => void;
  onSync: () => void;
}

export function RepoSetupView({ games, preference, actualSource, busy, onSource, onSync }: Props) {
  const [name, setName] = useState('');
  const folder = sanitizeFolderSegment(name);
  const exists = games.some((game) => game.folderName.toLowerCase() === name.trim().toLowerCase());
  const canCreate = Boolean(folder && !folder.startsWith('.') && !exists);
  const checkText = exists
    ? 'A game already uses this folder.'
    : !canCreate && name
      ? 'Enter a folder name without a slash or leading dot.'
      : '';
  return (
    <div className="studio-page">
      <div className="studio-source">
        <div className="source-icon">
          <FolderGit2 />
        </div>
        <div>
          <h2>
            {defaults.github.owner}/{defaults.github.repo}
          </h2>
          <p>
            <GitBranch size={13} /> {defaults.github.branch}
            <span> / </span>
            {defaults.github.gamesPath}
          </p>
        </div>
        <a className="action secondary" href={libraryFolder} target="_blank" rel="noreferrer">
          Open repository <ExternalLink size={14} />
        </a>
      </div>
      <div className="studio-columns">
        <section>
          <div className="section-line">
            <h2>Manage games</h2>
            <span className="count">{games.length}</span>
          </div>
          <div className="manage-games">
            {games.map((game) => {
              const infoFile = game.files.find((f) => f.name.toLowerCase() === 'meta.json');
              const meta = new URL(
                infoFile
                  ? repositoryLink('edit', infoFile.path)
                  : repositoryLink('new', game.folderPath, 'meta.json'),
              );
              if (!infoFile)
                meta.searchParams.set(
                  'value',
                  JSON.stringify(
                    {
                      title: game.title,
                      description: game.description || '',
                      version: game.version || '',
                    },
                    null,
                    2,
                  ),
                );
              return (
                <article className="manage-card" key={game.id}>
                  <div className="manage-title">
                    <GameArtwork game={game} variant="thumb" />
                    <div>
                      <h3>{game.title}</h3>
                      <small>{game.folderPath}</small>
                    </div>
                    <a
                      className="icon-btn"
                      href={repositoryLink('tree', game.folderPath)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={'Open folder for ' + game.title}
                    >
                      <FolderOpen size={18} />
                    </a>
                  </div>
                  <div className="manage-links">
                    <a
                      href={
                        game.entryFile
                          ? repositoryLink('edit', game.folderPath + '/' + game.entryFile)
                          : repositoryLink('new', game.folderPath, 'index.html')
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Code2 /> {game.entryFile ? 'Edit game' : 'Add entry file'}
                    </a>
                    <a href={meta.href} target="_blank" rel="noreferrer">
                      <FilePenLine /> Edit listing
                    </a>
                    <a
                      href={repositoryLink('upload', game.folderPath)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ImagePlus /> Upload artwork
                    </a>
                  </div>
                </article>
              );
            })}
            {!games.length && <div className="empty-panel">Add a game to see it here.</div>}
          </div>
          <p className="studio-hint">
            Edits open in GitHub. Commit to <code>{defaults.github.branch}</code> and sync. Drop in{' '}
            <code>cover.jpg</code> and <code>banner.jpg</code> for custom art.
          </p>
        </section>
        <aside>
          <div className="section-line">
            <h2>Add a game</h2>
          </div>
          <div className="panel new-game">
            <label htmlFor="folder-name">Game folder name</label>
            <input
              id="folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Game"
              aria-describedby="folder-note"
            />
            <p id="folder-note">
              {checkText ||
                'Create the entry file on GitHub, then paste in your game and commit it.'}
            </p>
            {canCreate ? (
              <a
                className="action primary"
                href={repositoryLink('new', defaults.github.gamesPath, folder + '/index.html')}
                target="_blank"
                rel="noreferrer"
              >
                <Plus size={16} /> Create on GitHub <ExternalLink size={13} />
              </a>
            ) : (
              <button className="action primary" disabled>
                <Plus size={16} /> Create on GitHub
              </button>
            )}
            <a
              className="quiet-link"
              href={repositoryLink('upload', defaults.github.gamesPath)}
              target="_blank"
              rel="noreferrer"
            >
              Upload a game folder <ExternalLink size={13} />
            </a>
          </div>
        </aside>
      </div>
      <div className="source-settings">
        <SlidersHorizontal size={18} />
        <label htmlFor="lib-source">Library source</label>
        <select
          id="lib-source"
          value={preference}
          onChange={(e) => onSource(e.target.value as RepoSourceMode)}
          disabled={busy}
        >
          <option value="github">Live from GitHub</option>
          <option value="local">Packaged games</option>
        </select>
        <button className="action secondary" onClick={onSync} disabled={busy}>
          <RefreshCw size={14} className={busy ? 'spin' : ''} />
          {busy ? 'Syncing...' : 'Sync library'}
        </button>
        {actualSource === 'local' && preference === 'github' && (
          <small role="status">Showing the packaged library while GitHub is unavailable.</small>
        )}
      </div>
    </div>
  );
}
