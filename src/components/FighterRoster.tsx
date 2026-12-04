import { useState, type CSSProperties } from 'react';
import { Crosshair, Droplets, Shield, Wind } from 'lucide-react';

const fighters = [
  {
    id: 'demon',
    name: 'Demon',
    power: 'Deadeye',
    description:
      'Refill your magazine instantly and fire faster for four seconds.',
    cooldown: 18,
    color: '#f2b264',
    icon: Crosshair,
  },
  {
    id: 'vampire',
    name: 'Vampire',
    power: 'Blood Rite',
    description:
      'Siphon health from nearby enemies in sight. Each kill restores a little more.',
    cooldown: 20,
    color: '#e9839f',
    icon: Droplets,
  },
  {
    id: 'oni',
    name: 'Oni',
    power: 'Iron Roar',
    description:
      'Stagger nearby enemies and restore your armor. Enter the arena with extra protection.',
    cooldown: 22,
    color: '#f08c73',
    icon: Shield,
  },
  {
    id: 'djinn',
    name: 'Djinn',
    power: 'Slipstream',
    description:
      'Surge forward on smokeless flame with a brief burst of speed and protection.',
    cooldown: 16,
    color: '#79dcd6',
    icon: Wind,
  },
];

export function FighterRoster() {
  const [selected, setSelected] = useState(0);
  const fighter = fighters[selected];
  const PowerIcon = fighter.icon;
  return (
    <section className="roster-section" aria-labelledby="roster-heading">
      <div className="roster-editorial">
        <h2 className="editorial-title" id="roster-heading">
          Classes
        </h2>
        <p className="section-intro">
          4 playable classes, each with its own Q ability.
        </p>
        <div
          className="roster-picks"
          role="group"
          aria-label="Inspect a fighter"
        >
          {fighters.map((entry, index) => (
            <button
              type="button"
              key={entry.id}
              aria-pressed={selected === index}
              aria-controls="fighter-profile"
              onClick={() => setSelected(index)}
            >
              <span className="portrait-frame" aria-hidden="true">
                <img
                  src={'/art/roster/' + entry.id + '.png'}
                  alt=""
                  width="80"
                  height="120"
                />
              </span>
              {entry.name}
            </button>
          ))}
        </div>
      </div>
      <div
        className="fighter-profile"
        id="fighter-profile"
        style={{ '--fighter-color': fighter.color } as CSSProperties}
      >
        <div className="fighter-stage" aria-hidden="true">
          <div className="stage-target" />
          <img
            key={fighter.id}
            src={'/art/roster/' + fighter.id + '.png'}
            alt=""
            width="80"
            height="120"
          />
        </div>
        <div className="fighter-spec" aria-live="polite" aria-atomic="true">
          <div key={fighter.id}>
            <h3>{fighter.name}</h3>
            <p className="fighter-power">
              <PowerIcon size={16} aria-hidden="true" />
              {fighter.power}
            </p>
            <p className="power-description">{fighter.description}</p>
            <p className="power-cooldown">{fighter.cooldown}s cooldown</p>
          </div>
        </div>
      </div>
    </section>
  );
}
