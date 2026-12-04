import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ExternalLink, Github, Search, X } from 'lucide-react';
import { GameDetailView } from './components/GameDetailView';
import { StudioHero } from './components/StudioHero';
import { GamePlayerModal } from './components/GamePlayerModal';
import { LibraryGridView } from './components/LibraryGridView';
import { RepoSetupView } from './components/RepoSetupView';
import { filterGames } from './lib/repoParser';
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

function StudioMark() {
  return (
    <span aria-hidden="true" className="studio-mark">
      XY
    </span>
  );
}

export default function App() {
  const [source, setSource] = useState<RepoSourceMode>(preferredSource);
  const [actualSource, setActualSource] = useState<RepoSourceMode | null>(null);
  const [games, setGames] = useState<GameEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [route, setRoute] = useState(currentRoute);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState<GameEntry | null>(null);
  const search = useRef<HTMLInputElement>(null);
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
        {
          cache: 'no-store',
          signal: controller.signal,
        },
      );
      const data = (await response.json()) as GamesResponse & {
        error?: string;
      };
      if (!response.ok)
        throw new Error(data.error || 'Could not load the game library.');
      if (!controller.signal.aborted) {
        setGames(data.games);
        setActualSource(data.source);
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error ? e.message : 'Could not load the game library.',
        );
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
      setQuery('');
      setSearchOpen(false);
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
      : route === 'library' || detail
        ? 'library'
        : 'discover';
  const chosen = detail ? games.find((g) => g.id === route.slice(5)) : null;
  const searching = Boolean(query.trim());
  const viewingDetail = detail && !searching;
  const home = page === 'discover' && !searching;
  const list = filterGames(games, query);
  const closeSearch = () => {
    setQuery('');
    setSearchOpen(false);
    requestAnimationFrame(() => searchTrigger.current?.focus());
  };
  useEffect(() => {
    if (searchOpen) search.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        !playing &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !(
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            /INPUT|TEXTAREA|SELECT/.test(event.target.tagName))
        )
      ) {
        if (page !== 'studio') {
          event.preventDefault();
          setSearchOpen(true);
          search.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [playing, page]);
  return (
    <div className="shell">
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
      <header className="top-bar">
        <div className={'top-inner' + (searchOpen ? ' search-open' : '')}>
          <a
            href="#discover"
            className="identity"
            aria-label="XXYYZZ Game Studio home"
          >
            <StudioMark />
            <span>
              <b>XXYYZZ</b>
              <small>Games</small>
            </span>
          </a>
          <nav className="primary-nav" aria-label="Main navigation">
            {(['discover', 'library', 'studio'] as const).map((item) => (
              <a
                key={item}
                href={'#' + item}
                onClick={() => {
                  setQuery('');
                  setSearchOpen(false);
                }}
                aria-current={page === item ? 'page' : undefined}
              >
                {item === 'discover'
                  ? 'Home'
                  : item === 'library'
                    ? 'Games'
                    : 'Manage'}
              </a>
            ))}
          </nav>
          <div className="top-tools">
            {page !== 'studio' &&
              (searchOpen ? (
                <div className="search" role="search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    ref={search}
                    type="search"
                    aria-label="Search games"
                    placeholder="Search games"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') closeSearch();
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={closeSearch}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  ref={searchTrigger}
                  className="search-trigger"
                  aria-label="Search games"
                  onClick={() => setSearchOpen(true)}
                >
                  <Search size={17} />
                  <span>Search games</span>
                  <kbd>/</kbd>
                </button>
              ))}
            <a
              href={repository}
              target="_blank"
              rel="noreferrer"
              className="repo-top"
              aria-label="GitHub repository"
            >
              <Github size={19} />
            </a>
          </div>
        </div>
      </header>
      <main
        className={'content' + (home ? ' front-page' : '')}
        id="main-content"
        tabIndex={-1}
      >
        {home && <StudioHero />}
        {page === 'studio' && (
          <div className="page-heading">
            <h1>Manage games</h1>
          </div>
        )}
        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={16} />
            {error}
            <button onClick={() => void sync()}>Retry</button>
          </div>
        )}
        {loading ? (
          <div className="loading-panel" role="status">
            Loading...
          </div>
        ) : page === 'studio' ? (
          <RepoSetupView
            games={games}
            actualSource={actualSource}
            preference={source}
            onSource={setPreference}
            busy={busy}
            onSync={sync}
          />
        ) : viewingDetail ? (
          chosen ? (
            <GameDetailView game={chosen} onPlay={play} />
          ) : (
            <div className="empty-panel">
              <h2>Game unavailable</h2>
              <a className="action secondary" href="#library">
                Back to library
              </a>
            </div>
          )
        ) : (
          <LibraryGridView
            games={list}
            home={home}
            query={query}
            onPlay={play}
            onClear={() => setQuery('')}
          />
        )}
      </main>
      <footer className="site-foot">
        <div>
          <StudioMark /> XXYYZZ
        </div>
        <nav className="footer-nav" aria-label="Studio links">
          <a href="#studio">Manage</a>
          <a href={repository} target="_blank" rel="noreferrer">
            GitHub <ExternalLink size={13} />
          </a>
        </nav>
      </footer>
      {playing && <GamePlayerModal game={playing} onClose={closePlay} />}
    </div>
  );
}
