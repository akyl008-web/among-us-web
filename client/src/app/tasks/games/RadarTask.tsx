import { useEffect, useRef, useState } from 'react';
import { sfx } from '../sfx';

const PERIOD_MS = 2400;
const VISIBLE_DEG = 75;
const R = 120;

interface Contact {
  angle: number; // degrees, 0 = up, clockwise
  dist: number; // 0..1
}

function makeContacts(): Contact[] {
  const base = Math.random() * 360;
  return Array.from({ length: 4 }, (_, i) => ({
    angle: (base + i * 90 + (Math.random() * 40 - 20) + 360) % 360,
    dist: 0.35 + Math.random() * 0.5,
  }));
}

/** Security cameras: catch each contact while the radar sweep lights it up. */
export function RadarTask({ onDone }: { onDone: () => void }) {
  const [contacts] = useState(makeContacts);
  const [angle, setAngle] = useState(0);
  const [locked, setLocked] = useState<number[]>([]);
  const [miss, setMiss] = useState(false);
  const done = useRef(false);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setAngle((((now - start) % PERIOD_MS) / PERIOD_MS) * 360);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  /** How long ago (in degrees) the sweep passed the contact: 0 = right now. */
  const behind = (c: Contact) => (angle - c.angle + 360) % 360;

  const hit = (i: number) => {
    if (done.current || locked.includes(i)) return;
    if (behind(contacts[i]!) <= VISIBLE_DEG) {
      sfx.blip();
      const next = [...locked, i];
      setLocked(next);
      if (next.length === contacts.length) {
        done.current = true;
        window.setTimeout(onDone, 300);
      }
    } else {
      sfx.error();
      setMiss(true);
      window.setTimeout(() => setMiss(false), 300);
    }
  };

  const pos = (c: Contact) => {
    const rad = ((c.angle - 90) * Math.PI) / 180;
    return { x: R + Math.cos(rad) * c.dist * (R - 10), y: R + Math.sin(rad) * c.dist * (R - 10) };
  };

  return (
    <div className="radar">
      <svg viewBox={`0 0 ${R * 2} ${R * 2}`} className={`radar-screen${miss ? ' shake' : ''}`}>
        <defs>
          <radialGradient id="radarBg">
            <stop offset="0" stopColor="#0b3b2e" />
            <stop offset="1" stopColor="#03140f" />
          </radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#34d399" stopOpacity="0" />
            <stop offset="1" stopColor="#34d399" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <circle cx={R} cy={R} r={R - 2} fill="url(#radarBg)" stroke="#1f6f55" strokeWidth="3" />
        {[0.33, 0.66].map((k) => (
          <circle
            key={k}
            cx={R}
            cy={R}
            r={(R - 2) * k}
            fill="none"
            stroke="#1f6f55"
            strokeDasharray="4 6"
          />
        ))}
        <line x1={R} y1="4" x2={R} y2={R * 2 - 4} stroke="#1f6f55" />
        <line x1="4" y1={R} x2={R * 2 - 4} y2={R} stroke="#1f6f55" />
        <g transform={`rotate(${angle} ${R} ${R})`}>
          <path
            d={`M ${R} ${R} L ${R} 4 A ${R - 4} ${R - 4} 0 0 0 ${R - (R - 4) * Math.sin((VISIBLE_DEG * Math.PI) / 180)} ${R - (R - 4) * Math.cos((VISIBLE_DEG * Math.PI) / 180)} Z`}
            fill="url(#sweep)"
          />
          <line x1={R} y1={R} x2={R} y2="4" stroke="#6ee7b7" strokeWidth="2" />
        </g>
        {contacts.map((c, i) => {
          const p = pos(c);
          const isLocked = locked.includes(i);
          const glow = isLocked ? 1 : Math.max(0, 1 - behind(c) / VISIBLE_DEG);
          return (
            <g key={i} onPointerDown={() => hit(i)} className="radar-contact">
              <circle cx={p.x} cy={p.y} r="16" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isLocked ? 7 : 6}
                fill={isLocked ? '#facc15' : '#a7f3d0'}
                opacity={isLocked ? 1 : glow}
              />
              {isLocked && (
                <circle cx={p.x} cy={p.y} r="12" fill="none" stroke="#facc15" strokeWidth="2" />
              )}
            </g>
          );
        })}
      </svg>
      <p className="task-feedback">
        Сигналов поймано: <strong>{locked.length}</strong> / {contacts.length}
      </p>
    </div>
  );
}
