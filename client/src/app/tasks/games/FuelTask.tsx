import { useRef, useState } from 'react';
import { sfx } from '../sfx';
import { tickOnSteps, useHold } from '../useHold';

const BAND_LOW = 0.78;
const BAND_HIGH = 0.94;

/** Fill the canister into the green band and release. Overfill spills and you lose fuel. */
export function FuelTask({ onDone }: { onDone: () => void }) {
  const finished = useRef(false);
  const [done, setDone] = useState(false);
  const [spills, setSpills] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const { progress, holding, bind } = useHold({
    fillPerSec: 0.3,
    active: !done,
    onFrame: (next, prev, held) => {
      if (held) tickOnSteps(prev, next, sfx.tick, 20);
      if (next >= 1) {
        sfx.spill();
        setSpills((s) => s + 1);
        setMessage('Перелив! Часть топлива пролилась.');
        return 0.25;
      }
    },
    onRelease: (level) => {
      if (finished.current) return;
      if (level >= BAND_LOW && level <= BAND_HIGH) {
        finished.current = true;
        setDone(true);
        setMessage(null);
        onDone();
      } else if (level > 0.05 && level < BAND_LOW) {
        setMessage('Мало. Долейте до зелёной зоны.');
      }
    },
  });

  const level = Math.min(1, progress);
  const inBand = level >= BAND_LOW && level <= BAND_HIGH;

  return (
    <div className="fuel">
      <div className="fuel-scene">
        <div className={`nozzle${holding ? ' nozzle--pouring' : ''}`}>
          <span className="stream" />
        </div>
        <div className="canister">
          <div
            className="band"
            style={{ bottom: `${BAND_LOW * 100}%`, height: `${(BAND_HIGH - BAND_LOW) * 100}%` }}
          />
          <div className="liquid" style={{ height: `${level * 100}%` }}>
            <div className="wave" />
            {holding && (
              <>
                <span className="bubble" style={{ left: '30%' }} />
                <span className="bubble" style={{ left: '62%', animationDelay: '0.4s' }} />
              </>
            )}
          </div>
          <span className={`fuel-pct${inBand ? ' fuel-pct--ok' : ''}`}>
            {Math.round(level * 100)}%
          </span>
        </div>
      </div>
      <p className={message ? 'task-feedback task-feedback--warn' : 'task-feedback'}>
        {message ?? (inBand ? 'Отлично! Отпустите кнопку.' : 'Цель: зелёная зона')}
        {spills > 0 && <span className="muted"> · переливов: {spills}</span>}
      </p>
      <button
        type="button"
        className={`btn btn--primary btn--big hold-button${holding ? ' hold-button--active' : ''}`}
        {...bind}
      >
        {holding ? 'Заправка…' : 'Удерживайте, чтобы лить'}
      </button>
    </div>
  );
}
