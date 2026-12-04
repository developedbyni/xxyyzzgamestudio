import { ArrowDownRight } from 'lucide-react';

export function StudioHero() {
  return (
    <section className="studio-hero" aria-labelledby="studio-title">
      <div className="studio-poster">
        <div className="poster-copy">
          <h1 id="studio-title" aria-label="XXYYZZ">
            <span className="poster-studio">developedbyni</span>
            <span className="poster-wordmark">XXYYZZ</span>
          </h1>
          <p>
            small browser games. click anything below and play straight in the tab.
          </p>
          <a className="poster-action" href="#library">
            All games <ArrowDownRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div className="cartridge-art" aria-hidden="true">
          <div className="cartridge-shadow" />
          {['graphite', 'violet', 'ivory'].map((color) => (
            <img
              key={color}
              className={'cartridge cartridge-' + color}
              src={'/art/studio/cartridge-' + color + '.png'}
              alt=""
              width="422"
              height="300"
              draggable={false}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
