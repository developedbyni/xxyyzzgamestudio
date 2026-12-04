import { useState } from 'react';
import { FighterRoster } from './FighterRoster';
import { formatBytes } from '../lib/repoParser';
import type { GameEntry } from '../lib/types';
import { descriptionFor, isHelldrip, repositoryLink } from '../lib/studio';
import { artworkFor, GameArtwork } from './GameArtwork';

const helldripModes = [
  {
    title: 'Survival',
    art: 'survival',
    text: 'Endless cathedral waves. Four color-lit wing altars, coin drops, and escalating angel bosses.',
  },
  {
    title: 'Defense',
    art: 'protect',
    text: 'Guard the armored convoy while blast gates shift. Free supply slot roll between every wave (x2 Major Drop every 5th).',
  },
  {
    title: 'Escort',
    art: 'escort',
    text: 'Keep the Pilgrim alive past seal-pylon lockdowns and defeat Archangel Malakiel at the extraction gate.',
  },
];

export function GameDetailView({
  game,
  onPlay,
}: {
  game: GameEntry;
  onPlay: (game: GameEntry) => void;
}) {
  const [secondArt, setSecondArt] = useState(false);
  const helldrip = isHelldrip(game);
  const hasGallery =
    artworkFor(game, 'banner')?.src !== artworkFor(game, 'scene')?.src;
  const description = descriptionFor(game);

  return (
    <div className="zine-detail">
      <div className="zine-crumb">
        <a href="#discover">← back to releases</a>
        <span>/ {game.title.toLowerCase()}</span>
      </div>

      <section className="detail-top" aria-label={game.title + ' overview'}>
        <div className="detail-art-col">
          <div className="feat-frame">
            <GameArtwork
              game={game}
              variant={secondArt && hasGallery ? 'scene' : 'banner'}
              className="feat-img"
            />
          </div>
          {hasGallery && (
            <div className="feat-tabs" role="group" aria-label="Select artwork">
              <button
                type="button"
                aria-pressed={!secondArt}
                onClick={() => setSecondArt(false)}
              >
                01 / THE CITADEL
              </button>
              <button
                type="button"
                aria-pressed={secondArt}
                onClick={() => setSecondArt(true)}
              >
                02 / HELLFIRE CONVOY
              </button>
            </div>
          )}
        </div>

        <div className="detail-copy">
          <span className="detail-kicker">
            {helldrip ? 'ARENA FPS · SINGLE-PLAYER · BROWSER' : 'BROWSER GAME'}
          </span>
          <h1 className="zine-h1">{game.title.toUpperCase()}</h1>
          {description && <p className="feat-blurb">{description}</p>}
          <div className="feat-actions">
            <button
              type="button"
              className="zine-btn primary"
              disabled={!game.playUrl}
              onClick={() => onPlay(game)}
            >
              ▶ PLAY {game.title.toUpperCase()}
            </button>
            {game.playUrl && (
              <a
                className="zine-btn"
                href={game.playUrl}
                target="_blank"
                rel="noreferrer"
              >
                OPEN IN NEW TAB ↗
              </a>
            )}
          </div>
        </div>
      </section>

      {helldrip && (
        <section className="detail-section" aria-labelledby="mode-title">
          <div className="zine-sec-head">
            <h2 id="mode-title">MODES</h2>
            <span>3 WAYS TO PLAY</span>
          </div>
          <div className="zine-mode-grid">
            {helldripModes.map((mode) => (
              <article key={mode.art} className="zine-mode-card">
                <img
                  src={'/art/modes/' + mode.art + '.png'}
                  alt=""
                  loading="lazy"
                  width="128"
                  height="76"
                />
                <div>
                  <h3>{mode.title.toUpperCase()}</h3>
                  <p>{mode.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {helldrip && <FighterRoster />}

      <section className="zine-notes" aria-label="Build files and metadata">
        <div className="notes-col">
          <div className="zine-sec-head">
            <h2>BUILD FILES</h2>
            <span>{game.fileCount}</span>
          </div>
          <div className="zine-file-list">
            {game.files.length ? (
              game.files.map((file) => (
                <div className="zine-file-row" key={file.path}>
                  <div>
                    <strong>{file.name}</strong>
                    <small>
                      {file.isEntry ? 'entry file' : 'asset'} · {formatBytes(file.size)}
                    </small>
                  </div>
                  <a
                    href={repositoryLink('edit', file.path)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    view on github ↗
                  </a>
                </div>
              ))
            ) : (
              <p className="bench-copy">No files found.</p>
            )}
          </div>
        </div>

        <div className="notes-col bench-col">
          <div className="zine-sec-head">
            <h2>METADATA</h2>
            <span>SPEC</span>
          </div>
          <dl className="feat-specs">
            <div>
              <dt>PLATFORM</dt>
              <dd>Browser (HTML5 Canvas)</dd>
            </div>
            {helldrip && (
              <div>
                <dt>MODES</dt>
                <dd>Survival · Defense · Escort</dd>
              </div>
            )}
            <div>
              <dt>FOLDER</dt>
              <dd>{game.folderPath}</dd>
            </div>
          </dl>
          <div className="bench-links">
            <a
              className="zine-btn sm"
              href={repositoryLink('tree', game.folderPath)}
              target="_blank"
              rel="noreferrer"
            >
              BROWSE FOLDER ON GITHUB ↗
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
