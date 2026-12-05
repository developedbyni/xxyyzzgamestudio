import { ArrowLeft, ExternalLink, Maximize2, Minimize2, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { GameEntry } from '../lib/types';

interface GamePlayerModalProps {
  game: GameEntry;
  onClose: () => void;
}

export function GamePlayerModal({ game, onClose }: GamePlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    backButton.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded iframe environments
    }
  };

  const iframeSrc = game.playUrl
    ? `${game.playUrl}${game.playUrl.includes('?') ? '&' : '?'}v=${reloadNonce}`
    : '';

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${game.title}`}
      className="fixed inset-0 z-50 bg-[#090B0E] flex flex-col"
    >
      <header className="game-toolbar">
        <button ref={backButton} className="back-button" onClick={onClose}>
          <ArrowLeft size={16} /> <span>Back</span>
        </button>
        <strong className="playing-title">{game.title}</strong>
        <div className="player-tools">
          <button
            onClick={() => setReloadNonce((n) => n + 1)}
            aria-label="Reload game"
            title="Reload game"
          >
            <RotateCw size={17} />
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
          {game.playUrl && (
            <a
              href={game.playUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open standalone game"
              title="Open standalone game"
            >
              <ExternalLink size={17} />
            </a>
          )}
        </div>
      </header>

      <div className="flex-1 min-h-0 bg-[#090B0E]">
        {iframeSrc ? (
          <iframe
            ref={iframeRef}
            key={iframeSrc}
            src={iframeSrc}
            title={game.title}
            onLoad={() => iframeRef.current?.focus()}
            className="w-full h-full border-0 block bg-[#0D0F12]"
            allow="fullscreen; gamepad; autoplay"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6 text-sm text-[#9AA3B2]">
            No HTML entry file found for {game.title}.
          </div>
        )}
      </div>
    </div>
  );
}
