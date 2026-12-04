import { useState } from 'react';
import {
  ChevronDown,
  Gamepad2,
  Grid2X2,
  List,
  Monitor,
  Play,
  SearchX,
} from 'lucide-react';
import type { GameEntry } from '../lib/types';
import { gameDetailLink } from '../lib/studio';
import { GameArtwork } from './GameArtwork';

type Layout = 'grid' | 'list';
const layoutKey = 'xxyyzz-catalog-layout';
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

function savedLayout(): Layout | null {
  try {
    const value = localStorage.getItem(layoutKey);
    return value === 'grid' || value === 'list' ? value : null;
  } catch {
    return null;
  }
}

export function LibraryGridView({
  games,
  home = false,
  query = '',
  onPlay,
  onClear,
}: {
  games: GameEntry[];
  home?: boolean;
  query?: string;
  onPlay: (game: GameEntry) => void;
  onClear: () => void;
}) {
  const [preferredLayout, setPreferredLayout] = useState<Layout | null>(
    savedLayout,
  );
  const [reverse, setReverse] = useState(false);
  const layout = preferredLayout ?? (games.length < 3 ? 'list' : 'grid');
  const results = [...games].sort(
    (a, b) => collator.compare(a.title, b.title) * (reverse ? -1 : 1),
  );
  const Heading = home ? 'h2' : 'h1';
  const CardHeading = home ? 'h3' : 'h2';
  const setLayout = (next: Layout) => {
    setPreferredLayout(next);
    try {
      localStorage.setItem(layoutKey, next);
    } catch {
      /* Optional display preference. */
    }
  };
  return (
    <section className="catalog" aria-labelledby="catalog-heading">
      <div className="catalog-header">
        <div>
          <Heading id="catalog-heading">
            {query.trim() ? 'Results' : 'Releases'}
          </Heading>
          <p className="catalog-count" role="status">
            {games.length} {games.length === 1 ? 'game' : 'games'}
            {query.trim() ? ' found' : ''}
          </p>
        </div>
        {games.length > 0 && (
          <div className="catalog-tools">
            {games.length > 1 && (
              <label className="catalog-sort">
                <select
                  aria-label="Sort games"
                  value={reverse ? 'za' : 'az'}
                  onChange={(e) => setReverse(e.target.value === 'za')}
                >
                  <option value="az">A to Z</option>
                  <option value="za">Z to A</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            )}
            <div
              className="layout-switch"
              role="group"
              aria-label="Catalog layout"
            >
              <button
                type="button"
                aria-label="Grid view"
                title="Grid view"
                aria-pressed={layout === 'grid'}
                onClick={() => setLayout('grid')}
              >
                <Grid2X2 size={17} />
              </button>
              <button
                type="button"
                aria-label="List view"
                title="List view"
                aria-pressed={layout === 'list'}
                onClick={() => setLayout('list')}
              >
                <List size={19} />
              </button>
            </div>
          </div>
        )}
      </div>
      {results.length ? (
        <div className={'catalog-entries catalog-' + layout}>
          {results.map((game) => (
            <article key={game.id} className="catalog-entry">
              <a
                className="catalog-art"
                href={gameDetailLink(game)}
                aria-label={'View ' + game.title + ' details'}
              >
                <GameArtwork
                  lazy
                  game={game}
                  variant={game.coverUrl ? 'cover' : 'banner'}
                />
              </a>
              <div className="catalog-info">
                <CardHeading>
                  <a href={gameDetailLink(game)}>{game.title}</a>
                </CardHeading>
                <p className="catalog-meta">
                  <Monitor size={14} aria-hidden="true" /> Browser game{' '}
                  {game.version && <span>· {game.version}</span>}
                </p>
                {game.description && (
                  <p className="catalog-description">{game.description}</p>
                )}
              </div>
              <div className="catalog-actions">
                <button
                  type="button"
                  className="catalog-play"
                  aria-label={'Play ' + game.title}
                  disabled={!game.playUrl}
                  onClick={() => onPlay(game)}
                >
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                  {game.playUrl ? 'Play' : 'Unavailable'}
                </button>
                <a
                  className="catalog-details"
                  href={gameDetailLink(game)}
                  aria-label={'Details for ' + game.title}
                >
                  Details
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-panel">
          {query.trim() ? <SearchX /> : <Gamepad2 />}
          <h3>
            {query.trim() ? 'Nothing matched' : 'No games yet'}
          </h3>
          {query.trim() ? (
            <button className="action secondary" onClick={onClear}>
              Clear search
            </button>
          ) : (
            <a className="action secondary" href="#studio">
              Add your first game
            </a>
          )}
        </div>
      )}
    </section>
  );
}
