import { useCallback, useEffect, useRef, useState } from 'react';
import { GameDetailView } from './components/GameDetailView';
import { GamePlayerModal } from './components/GamePlayerModal';
import { LibraryGridView } from './components/LibraryGridView';
import { RepoSetupView } from './components/RepoSetupView';
import { repository } from './lib/studio';
import type { GameEntry, GamesResponse, RepoSourceMode } from './lib/types';
import defaults from '../launcher.config.json';

const STORAGE_KEY = 'vault-launcher-repo-config-v1';
function preferredSource(): RepoSourceMode {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved?.source === 'local' || saved?.source === 'github')
      return saved.source;
  } catch {
    /* Storage is optional. */
  }
  return defaults.source === 'local' ? 'local' : 'github';
}

function currentRoute() {
  const hash = window.location.hash.slice(1);
  try {
    return decodeURIComponent(hash) || 'discover';
  } catch {
    return 'discover';
  }
}

export default function App() {
  const [source, setSource] = useState<RepoSourceMode>(preferredSource);
  const [actualSource, setActualSource] = useState<RepoSourceMode | null>(null);
  const [games, setGames] = useState<GameEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [route, setRoute] = useState(currentRoute);
  const [playing, setPlaying] = useState<GameEntry | null>(null);
  const pending = useRef<AbortController | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const sync = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(
        '/api/games?' + new URLSearchParams({ source }),
        { cache: 'no-store', signal: controller.signal },
      );
      const data = (await response.json()) as GamesResponse & {
        error?: string;
      };
      if (!response.ok)
        throw new Error(data.error || 'Could not load games.');
      if (!controller.signal.aborted) {
        setGames(data.games);
        setActualSource(data.source);
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : 'Could not load games.');
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false);
        setLoading(false);
      }
    }
  }, [source]);

  useEffect(() => {
    void sync();
    return () => pending.current?.abort();
  }, [sync]);

  useEffect(() => {
    const navigate = () => {
      setRoute(currentRoute());
      setPlaying(null);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  const setPreference = (next: RepoSourceMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ source: next }));
    } catch {
      /* Browser storage is optional. */
    }
    setSource(next);
  };

  const play = (game: GameEntry) => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setPlaying(game);
  };

  const closePlay = useCallback(() => {
    setPlaying(null);
    requestAnimationFrame(() => previousFocus.current?.focus());
  }, []);

  const detail = route.startsWith('game/');
  const page =
    route === 'studio'
      ? 'studio'
      : detail
        ? 'detail'
        : 'discover';
  const chosen = detail ? games.find((g) => g.id === route.slice(5)) : null;

  return (
    <div className="zine-shell">
      <a
        className="skip"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Skip to content
      </a>

      <header className="zine-mast">
        <div className="zine-wrap mast-row">
          <a href="#discover" className="mast-brand" aria-label="XXYYZZ home">
            <span className="mast-stamp" aria-hidden="true">XY</span>
            <strong>XXYYZZ</strong>
            <span className="mast-sub">browser games by ni</span>
          </a>
          <nav className="mast-links" aria-label="Primary navigation">
            <a href="#discover" aria-current={page === 'discover' ? 'page' : undefined}>
              releases
            </a>
            <a href={repository} target="_blank" rel="noreferrer">
              github ↗
            </a>
          </nav>
        </div>
      </header>

      <main className="zine-wrap zine-main" id="main-content" tabIndex={-1}>
        {error && (
          <div className="zine-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => void sync()}>
              retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="zine-loading" role="status">
            LOADING SHEET...
          </div>
        ) : page === 'studio' ? (
          <div className="zine-subpage">
            <div className="zine-crumb">
              <a href="#discover">← back to releases</a>
              <span>/ source settings</span>
            </div>
            <h1 className="zine-h1">SOURCE & REPO</h1>
            <RepoSetupView
              games={games}
              actualSource={actualSource}
              preference={source}
              onSource={setPreference}
              busy={busy}
              onSync={sync}
            />
          </div>
        ) : page === 'detail' ? (
          chosen ? (
            <GameDetailView game={chosen} onPlay={play} />
          ) : (
            <div className="zine-empty">
              <h2>GAME NOT FOUND</h2>
              <a className="zine-btn" href="#discover">
                ← back to releases
              </a>
            </div>
          )
        ) : (
          <LibraryGridView games={games} onPlay={play} />
        )}
      </main>

      <footer className="zine-foot">
        <div className="zine-wrap foot-row">
          <span>XXYYZZ · built by ni · hosted on cloudflare workers</span>
          <nav className="foot-links" aria-label="Footer links">
            <a href={repository} target="_blank" rel="noreferrer">
              source
            </a>
            <a href="#studio">manage</a>
          </nav>
        </div>
      </footer>

      {playing && <GamePlayerModal game={playing} onClose={closePlay} />}
    </div>
  );
}
