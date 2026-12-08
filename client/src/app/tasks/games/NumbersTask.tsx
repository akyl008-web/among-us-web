import { useState } from 'react';
import { sfx } from '../sfx';

const COUNT = 10;

function shuffled<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Unlock the panel: press 1 → 10 in order. A mistake resets the sequence. */
export function NumbersTask({ onDone }: { onDone: () => void }) {
  const [order] = useState(() => shuffled(Array.from({ length: COUNT }, (_, i) => i + 1)));
  const [next, setNext] = useState(1);
  const [wrong, setWrong] = useState<number | null>(null);

  const press = (n: number) => {
    if (next > COUNT) return;
    if (n !== next) {
      sfx.error();
      setWrong(n);
      setNext(1);
      window.setTimeout(() => setWrong(null), 400);
      return;
    }
    sfx.pad(n - 1);
    setNext(n + 1);
    if (n === COUNT) window.setTimeout(onDone, 250);
  };

  return (
    <div className={`numbers${wrong !== null ? ' shake' : ''}`}>
      <div className="numbers-grid">
        {order.map((n) => (
          <button
            key={n}
            type="button"
            className={`num-btn${n < next ? ' num-btn--done' : ''}${wrong === n ? ' num-btn--wrong' : ''}`}
            onClick={() => press(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="numbers-progress">
        {Array.from({ length: COUNT }, (_, i) => (
          <span key={i} className={i + 1 < next ? 'lamp lamp--on' : 'lamp'} />
        ))}
      </div>
    </div>
  );
}
