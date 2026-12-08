import { useRef, useState } from 'react';
import type { PlayerColor } from '@stellar/shared';
import { Avatar } from '../../components/Avatar';
import { sfx } from '../sfx';
import { tickOnSteps, useHold } from '../useHold';

const SCAN_SECONDS = 3.2;

/** Medical scan: stand on the platform and hold while the beam sweeps over you. */
export function ScanTask({
  onDone,
  name,
  color,
}: {
  onDone: () => void;
  name: string;
  color: PlayerColor;
}) {
  const finished = useRef(false);
  const [done, setDone] = useState(false);
  const { progress, holding, bind } = useHold({
    fillPerSec: 1 / SCAN_SECONDS,
    decayPerSec: 0.12,
    active: !done,
    onFrame: (next, prev) => {
      tickOnSteps(prev, next, sfx.tick);
      if (next >= 1 && !finished.current) {
        finished.current = true;
        setDone(true);
        onDone();
        return 1;
      }
    },
  });

  const lines = [
    `ID: ${name.toUpperCase()}`,
    'РОСТ: 104 см',
    'МАССА: 62 кг',
    'ГРУППА КРОВИ: B+',
    'СТАТУС: ЗДОРОВ',
  ];
  const pct = Math.min(100, Math.round(progress * 100));

  return (
    <div className="scan">
      <div className={`scan-bay${holding ? ' scan-bay--active' : ''}`}>
        <div className="scan-grid" />
        <div className="scan-avatar">
          <Avatar color={color} size={86} />
        </div>
        <div className="scan-platform" />
        <div className="scan-beam" />
      </div>
      <div className="scan-side">
        <div className="readout">
          {lines.map((line, i) => (
            <p
              key={line}
              className={
                progress > (i + 1) / (lines.length + 1)
                  ? 'readout-line readout-line--on'
                  : 'readout-line'
              }
            >
              {progress > (i + 1) / (lines.length + 1) ? line : '•••'}
            </p>
          ))}
        </div>
        <div className="progress progress--big">
          <div className="progress-fill progress-fill--ok" style={{ width: `${pct}%` }} />
        </div>
        <button
          type="button"
          className={`btn btn--primary btn--big hold-button${holding ? ' hold-button--active' : ''}`}
          {...bind}
        >
          {pct >= 100 ? 'Готово' : holding ? `Сканирование… ${pct}%` : 'Удерживайте для скана'}
        </button>
      </div>
    </div>
  );
}
