import { useEffect, useState } from 'react';
import { sfx } from '../sfx';

const ROUND_LENGTHS = [3, 4, 5];
const STEP_MS = 620;
const LIT_MS = 380;

type Mode = 'show' | 'input' | 'won';

/** Memory game: watch which cells light up, then repeat. Three growing rounds. */
export function SimonTask({ onDone }: { onDone: () => void }) {
  const [sequence] = useState(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 9)));
  const [round, setRound] = useState(0);
  const [mode, setMode] = useState<Mode>('show');
  const [pos, setPos] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [fail, setFail] = useState(false);

  // Play back the current round.
  useEffect(() => {
    if (mode !== 'show') return;
    const length = ROUND_LENGTHS[round]!;
    const timers: number[] = [];
    for (let i = 0; i < length; i++) {
      const pad = sequence[i]!;
      timers.push(
        window.setTimeout(
          () => {
            setLit(pad);
            sfx.pad(pad);
          },
          700 + i * STEP_MS,
        ),
      );
      timers.push(window.setTimeout(() => setLit(null), 700 + i * STEP_MS + LIT_MS));
    }
    timers.push(
      window.setTimeout(
        () => {
          setPos(0);
          setMode('input');
        },
        700 + length * STEP_MS,
      ),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [mode, round, sequence]);

  const press = (pad: number) => {
    if (mode !== 'input') return;
    setLit(pad);
    window.setTimeout(() => setLit((l) => (l === pad ? null : l)), 200);
    if (sequence[pos] !== pad) {
      sfx.error();
      setFail(true);
      setMode('show'); // replay the same round
      window.setTimeout(() => setFail(false), 500);
      return;
    }
    sfx.pad(pad);
    const nextPos = pos + 1;
    if (nextPos < ROUND_LENGTHS[round]!) {
      setPos(nextPos);
      return;
    }
    if (round === ROUND_LENGTHS.length - 1) {
      setMode('won');
      window.setTimeout(onDone, 300);
    } else {
      setMode('won');
      window.setTimeout(() => {
        setRound(round + 1);
        setMode('show');
      }, 500);
    }
  };

  return (
    <div className={`simon${fail ? ' shake' : ''}`}>
      <div className="simon-status">
        <div className="simon-rounds">
          {ROUND_LENGTHS.map((_, i) => (
            <span
              key={i}
              className={
                i < round || (i === round && mode === 'won')
                  ? 'lamp lamp--on'
                  : i === round
                    ? 'lamp lamp--current'
                    : 'lamp'
              }
            />
          ))}
        </div>
        <span className="muted">
          {mode === 'show'
            ? 'Смотрите…'
            : mode === 'input'
              ? `Повторите: ${pos}/${ROUND_LENGTHS[round]}`
              : 'Верно!'}
        </span>
      </div>
      <div className={`simon-grid${mode === 'input' ? ' simon-grid--input' : ''}`}>
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`pad${lit === i ? ' pad--lit' : ''}`}
            onClick={() => press(i)}
            disabled={mode !== 'input'}
            aria-label={`Ячейка ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
