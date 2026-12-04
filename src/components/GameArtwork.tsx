import { useState, type CSSProperties } from 'react';
import type { GameEntry } from '../lib/types';
import { isHelldrip } from '../lib/studio';

type ArtworkVariant = 'banner' | 'cover' | 'thumb' | 'scene';

const helldripArt = {
  banner: {
    src: '/art/helldrip-citadel.png',
    alt: 'Three Helldrip fighters beneath a red eclipse at the citadel',
  },
  scene: {
    src: '/art/helldrip-convoy.png',
    alt: 'The Djinn guarding the glowing Hellfire Convoy',
  },
  cover: {
    src: '/art/helldrip-sleeve.png',
    alt: 'A horned Helldrip fighter framed by a cathedral arch',
  },
};

export function artworkFor(game: GameEntry, variant: ArtworkVariant) {
  const banner = variant === 'banner' || variant === 'scene';
  const supplied = banner
    ? game.bannerUrl || game.coverUrl
    : game.coverUrl || game.bannerUrl;
  if (supplied)
    return { src: supplied, alt: game.title + ' artwork', pixel: false };
  if (!isHelldrip(game)) return null;
  return {
    ...helldripArt[variant === 'thumb' ? 'cover' : variant],
    pixel: true,
  };
}

export function GameArtwork({
  game,
  variant,
  className = '',
  lazy = false,
}: {
  game: GameEntry;
  variant: ArtworkVariant;
  className?: string;
  lazy?: boolean;
}) {
  const art = artworkFor(game, variant);
  const [failed, setFailed] = useState<string | null>(null);
  if (art && art.src !== failed) {
    return (
      <img
        className={'game-art ' + (art.pixel ? 'pixel-art ' : '') + className}
        alt={art.alt}
        src={art.src}
        loading={lazy ? 'lazy' : undefined}
        onError={() => setFailed(art.src)}
      />
    );
  }
  const words = game.title.trim().split(/\s+/u);
  const initials =
    words.length > 1
      ? Array.from(words[0])[0] + Array.from(words[words.length - 1])[0]
      : Array.from(words[0]).slice(0, 2).join('');
  const hue = Array.from(game.id).reduce(
    (hash, char) => (hash * 31 + char.codePointAt(0)!) % 360,
    0,
  );
  return (
    <div
      className={'fallback-art ' + className}
      style={{ '--cover-hue': hue } as CSSProperties}
      role="img"
      aria-label={game.title + ' placeholder cover'}
    >
      <span aria-hidden="true">{initials.toUpperCase()}</span>
    </div>
  );
}
