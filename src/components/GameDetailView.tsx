import { useState } from 'react';
import { FighterRoster } from './FighterRoster';
import {
  ChevronRight,
  ExternalLink,
  FileCode2,
  FolderOpen,
  Gamepad2,
  Monitor,
  Play,
} from 'lucide-react';
import { formatBytes } from '../lib/repoParser';
import type { GameEntry } from '../lib/types';
import {
  descriptionFor,
  helldripRepo,
  helldripSite,
  isHelldrip,
  repositoryLink,
} from '../lib/studio';
import { artworkFor, GameArtwork } from './GameArtwork';

function Spotlight({
  game,
  onPlay,
}: {
  game: GameEntry;
  onPlay: (game: GameEntry) => void;
}) {
  const [secondArt, setSecondArt] = useState(false);
  const hasGallery =
    artworkFor(game, 'banner')?.src !== artworkFor(game, 'scene')?.src;
  const description = descriptionFor(game);
  const nativeTitle =
    isHelldrip(game) && game.title.trim().toLowerCase() === 'helldrip';
  return (
    <section className="spotlight" aria-label={game.title + ' spotlight'}>
      <div className="scene-stack">
        <div
          className="scene-layer"
          data-active={!hasGallery || !secondArt}
          aria-hidden={hasGallery && secondArt}
        >
          <GameArtwork game={game} variant="banner" className="hero-art" />
        </div>
        {hasGallery && (
          <div
            className="scene-layer"
            data-active={secondArt}
            aria-hidden={!secondArt}
          >
            <GameArtwork game={game} variant="scene" className="hero-art" />
          </div>
        )}
      </div>
      <div className="spotlight-shade" />
      <div className="hero-copy">
        <h1 className={'hero-title' + (game.title.length > 12 ? ' long' : '')}>
          {nativeTitle ? (
            <img
              className="game-wordmark"
              src="/art/helldrip-wordmark.png"
              alt={game.title}
              width="187"
              height="54"
            />
          ) : (
            game.title
          )}
        </h1>
        <div className="genres">
          {isHelldrip(game) ? (
            <>
              <span>Arena FPS</span>
              <i />
              <span>Single-player</span>
              <i />
              <span>Browser</span>
            </>
          ) : (
            <span>Browser game</span>
          )}
          {game.version && (
            <>
              <i />
              <span>{game.version}</span>
            </>
          )}
        </div>
        {description && <p className="hero-description">{description}</p>}
        <div className="button-row hero-actions">
          <button
            className="action primary"
            disabled={!game.playUrl}
            onClick={() => onPlay(game)}
            aria-label={'Play ' + game.title}
          >
            <Play size={16} fill="currentColor" />
            {game.playUrl ? 'Play' : 'Unavailable'}
          </button>
          {game.playUrl && (
            <a
              className="action glass"
              href={game.playUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open in tab <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
      {hasGallery && (
        <div
          className="scene-dock"
          role="group"
          aria-label="Select feature artwork"
        >
          {(['banner', 'scene'] as const).map((variant, i) => (
            <button
              type="button"
              key={variant}
              aria-label={
                i ? 'Show the Hellfire Convoy' : 'Show the citadel fighters'
              }
              aria-pressed={i === Number(secondArt)}
              onClick={() => setSecondArt(Boolean(i))}
            >
              <span className="scene-thumb" aria-hidden="true">
                <GameArtwork game={game} variant={variant} />
              </span>
              <span>{i ? 'Hellfire Convoy' : 'The Citadel'}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

const helldripModes = [
  {
    title: 'Survival',
    art: 'survival',
    text: 'Endless waves in the courtyard. Stay alive as long as you can.',
  },
  {
    title: 'Defense',
    art: 'protect',
    text: 'Keep the convoy intact. Supply slot roll between every wave.',
  },
  {
    title: 'Escort',
    art: 'escort',
    text: 'Push the pilgrim past the seal gates to extraction.',
  },
];

export function GameDetailView({
  game,
  onPlay,
}: {
  game: GameEntry;
  onPlay: (game: GameEntry) => void;
}) {
  return (
    <>
      <div className="breadcrumb">
        <a href="#library">Library</a>
        <ChevronRight size={14} />
        {game.title}
      </div>
      <Spotlight key={game.id} game={game} onPlay={onPlay} />
      {isHelldrip(game) && (
        <section className="mode-section" aria-labelledby="mode-title">
          <h2 className="editorial-title" id="mode-title">
            Modes
          </h2>
          <div className="mode-grid">
            {helldripModes.map((mode) => (
              <article key={mode.art}>
                <img
                  src={'/art/modes/' + mode.art + '.png'}
                  alt=""
                  loading="lazy"
                  width="128"
                  height="76"
                />
                <div>
                  <h3>{mode.title}</h3>
                  <p>{mode.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {isHelldrip(game) && <FighterRoster />}
      <div className="lower-grid detail-lower">
        <section>
          <div className="section-line">
            <h2>Files</h2>
            <span className="count">{game.fileCount}</span>
          </div>
          <div className="file-list">
            {game.files.length ? (
              game.files.map((file) => (
                <div className="file-row" key={file.path}>
                  <FileCode2 size={19} />
                  <span>
                    <b>{file.name}</b>
                    <small>
                      {file.isEntry ? 'Game entry' : 'Asset'} ·{' '}
                      {formatBytes(file.size)}
                    </small>
                  </span>
                  <a
                    className="quiet-link"
                    href={repositoryLink('edit', file.path)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Edit file <ExternalLink size={13} />
                  </a>
                </div>
              ))
            ) : (
              <p className="muted">No files in this folder.</p>
            )}
          </div>
        </section>
        <section>
          <div className="section-line">
            <h2>Info</h2>
          </div>
          <div className="info-panel">
            <p>
              <Monitor /> Platform <strong>Browser</strong>
            </p>
            {isHelldrip(game) && (
              <p>
                <Gamepad2 /> Modes <strong>Survival · Defense · Escort</strong>
              </p>
            )}
            {isHelldrip(game) && (
              <>
                <a
                  className="quiet-link"
                  href={helldripSite}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={16} /> Standalone site{' '}
                  <ExternalLink size={13} />
                </a>
                <a
                  className="quiet-link"
                  href={helldripRepo}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileCode2 size={16} /> Standalone repo{' '}
                  <ExternalLink size={13} />
                </a>
              </>
            )}
            <a
              className="quiet-link"
              href={repositoryLink('tree', game.folderPath)}
              target="_blank"
              rel="noreferrer"
            >
              <FolderOpen size={16} /> Game folder <ExternalLink size={13} />
            </a>
          </div>
        </section>
      </div>
    </>
  );
}