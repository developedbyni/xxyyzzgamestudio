import { useState } from 'react';
import type { GameEntry } from '../lib/types';
import { descriptionFor, gameDetailLink, isHelldrip, repository } from '../lib/studio';
import { artworkFor, GameArtwork } from './GameArtwork';

const PATCH_NOTES = [
  {
    ver: 'v0.4',
    text: 'Rebuilt HUD into a 320x44 Doom-style riveted iron status bar with big gold coin readout, baked per-tile sector lighting, gothic horizon skybox, armored war-rig convoy, bitcrushed SFX, and the top-middle 3-reel mechanical supply slot machine ([G] or free between Defense waves).',
  },
  {
    ver: 'v0.3',
    text: 'Added Defense convoy mode, Escort pilgrim mode, 4 playable classes with Q abilities, and slow-mo blood-drip death screen.',
  },
  {
    ver: 'v0.2',
    text: 'Added 5 guns with reload stages, automap [M], minimap FOV cone, and synthesized WebAudio effects.',
  },
];

function FeaturedRelease({
  game,
  onPlay,
}: {
  game: GameEntry;
  onPlay: (game: GameEntry) => void;
}) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const helldrip = isHelldrip(game);
  const hasSecondArt =
    artworkFor(game, 'banner')?.src !== artworkFor(game, 'scene')?.src;
  const blurb = helldrip
    ? 'Single-file retro 3D boomer shooter inspired by 93 Doom. Pick one of four demon classes, buy five weapons off cathedral altars, and survive three modes with a top-mounted mechanical supply slot machine.'
    : descriptionFor(game) || 'Playable straight in your browser with no install.';

  return (
    <section className="zine-feature" aria-labelledby="feat-title">
      <div className="feat-bar">
        <span className="feat-num">NO. 01</span>
        <span className="feat-tag">
          {helldrip ? 'BROWSER FPS · SINGLE-FILE HTML5 · v0.4' : 'BROWSER GAME · PLAYABLE IN TAB'}
        </span>
        <span className="feat-status">LIVE</span>
      </div>

      <div className="feat-grid">
        <div className="feat-media">
          <div
            className="feat-frame"
            role="button"
            tabIndex={0}
            aria-label={'Play ' + game.title}
            onClick={() => game.playUrl && onPlay(game)}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && game.playUrl) {
                e.preventDefault();
                onPlay(game);
              }
            }}
          >
            <GameArtwork
              game={game}
              variant={sceneIdx === 1 && hasSecondArt ? 'scene' : 'banner'}
              className="feat-img"
            />
            <span className="feat-play-stamp" aria-hidden="true">
              ▶ CLICK TO RUN
            </span>
          </div>
          {hasSecondArt && (
            <div className="feat-tabs" role="group" aria-label="Switch artwork">
              <button
                type="button"
                aria-pressed={sceneIdx === 0}
                onClick={() => setSceneIdx(0)}
              >
                01 / THE CITADEL
              </button>
              <button
                type="button"
                aria-pressed={sceneIdx === 1}
                onClick={() => setSceneIdx(1)}
              >
                02 / HELLFIRE CONVOY
              </button>
            </div>
          )}
        </div>

        <div className="feat-copy">
          <h1 id="feat-title" className="feat-title">
            {game.title}
          </h1>
          <p className="feat-blurb">{blurb}</p>

          <div className="feat-actions">
            <button
              type="button"
              className="zine-btn primary"
              disabled={!game.playUrl}
              onClick={() => onPlay(game)}
            >
              ▶ PLAY {game.title.toUpperCase()}
            </button>
            <a className="zine-btn" href={gameDetailLink(game)}>
              ROSTER & MODES
            </a>
            {game.playUrl && (
              <a
                className="zine-btn ghost"
                href={game.playUrl}
                target="_blank"
                rel="noreferrer"
              >
                FULL TAB ↗
              </a>
            )}
          </div>

          <dl className="feat-specs">
            <div>
              <dt>MODES</dt>
              <dd>{helldrip ? 'Survival · Defense · Escort' : 'Browser playable'}</dd>
            </div>
            <div>
              <dt>CONTROLS</dt>
              <dd>{helldrip ? 'WASD · Mouse · Q Ability · G Slot · M Map' : 'Keyboard / Mouse'}</dd>
            </div>
            <div>
              <dt>FORMAT</dt>
              <dd>Zero install · Runs in tab</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

export function LibraryGridView({
  games,
  onPlay,
}: {
  games: GameEntry[];
  onPlay: (game: GameEntry) => void;
}) {
  if (!games.length) {
    return (
      <div className="zine-empty">
        <h2>NO RELEASES YET</h2>
        <p>Drop a game folder with an index.html into /games on GitHub.</p>
        <a className="zine-btn" href="#studio">
          open source settings
        </a>
      </div>
    );
  }

  const featured = games.find((g) => isHelldrip(g)) || games[0];
  const rest = games.filter((g) => g.id !== featured.id);

  return (
    <div className="zine-front">
      <FeaturedRelease game={featured} onPlay={onPlay} />

      {rest.length > 0 && (
        <section className="zine-more" aria-labelledby="more-heading">
          <div className="zine-sec-head">
            <h2 id="more-heading">OTHER RELEASES</h2>
            <span>{rest.length} MORE</span>
          </div>
          <div className="more-list">
            {rest.map((game, idx) => (
              <article key={game.id} className="more-row">
                <span className="more-num">
                  {String(idx + 2).padStart(2, '0')}
                </span>
                <a className="more-thumb" href={gameDetailLink(game)}>
                  <GameArtwork lazy game={game} variant="thumb" />
                </a>
                <div className="more-meta">
                  <h3>
                    <a href={gameDetailLink(game)}>{game.title}</a>
                  </h3>
                  <p>{descriptionFor(game) || 'Playable in browser.'}</p>
                </div>
                <div className="more-actions">
                  <button
                    type="button"
                    className="zine-btn primary sm"
                    disabled={!game.playUrl}
                    onClick={() => onPlay(game)}
                  >
                    ▶ PLAY
                  </button>
                  <a className="zine-btn sm" href={gameDetailLink(game)}>
                    INFO
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="zine-notes" aria-label="Changelog and studio notes">
        <div className="notes-col">
          <div className="zine-sec-head">
            <h2>FIELD NOTES / HELLDRIP</h2>
            <span>LOG</span>
          </div>
          <ul className="patch-list">
            {PATCH_NOTES.map((item) => (
              <li key={item.ver}>
                <strong>{item.ver}</strong>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="notes-col bench-col">
          <div className="zine-sec-head">
            <h2>ABOUT XXYYZZ</h2>
            <span>NOTE</span>
          </div>
          <p className="bench-copy">
            Small independent browser games built by ni. No accounts, no launchers, no downloads. Every game here is wired directly to the GitHub repo and deployed on Cloudflare Workers.
          </p>
          <p className="bench-copy">
            More small weird experiments are on the workbench. Check the repo if you want to poke at the source or see commits as they land.
          </p>
          <div className="bench-links">
            <a className="zine-btn sm" href={repository} target="_blank" rel="noreferrer">
              GITHUB REPO ↗
            </a>
            <a className="zine-btn sm ghost" href={gameDetailLink(featured)}>
              HELLDRIP DOSSIER →
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
