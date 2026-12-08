import { useRef, useState } from 'react';
import { sfx } from '../sfx';
import { tickOnSteps, useHold } from '../useHold';

const SECONDS = 3.6;
const FILES = ['crew.db', 'logs.txt', 'map.bin', 'power.cfg', 'nav.dat', 'photo.png'];

/** Data transfer: hold while files fly from the terminal to the server. */
export function DownloadTask({ onDone }: { onDone: () => void }) {
  const finished = useRef(false);
  const [done, setDone] = useState(false);
  const { progress, holding, bind } = useHold({
    fillPerSec: 1 / SECONDS,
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
  const pct = Math.min(100, Math.round(progress * 100));
  const sent = Math.floor(progress * FILES.length);
  const left = Math.max(0, Math.ceil((1 - progress) * SECONDS));

  return (
    <div className="download">
      <div className="download-scene">
        <div className="terminal">
          <div className="terminal-screen">
            {FILES.map((f, i) => (
              <span key={f} className={i < sent ? 'file file--sent' : 'file'}>
                {f}
              </span>
            ))}
          </div>
          <span className="terminal-label">Кафетерий</span>
        </div>
        <div className={`packets${holding && pct < 100 ? ' packets--flying' : ''}`} aria-hidden>
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="packet" style={{ animationDelay: `${i * 0.18}s` }} />
          ))}
        </div>
        <div className="terminal terminal--server">
          <div className="server-racks">
            {Array.from({ length: 4 }, (_, i) => (
              <span
                key={i}
                className={holding ? 'rack rack--busy' : 'rack'}
                style={{ animationDelay: `${i * 0.12}s` }}
              />
            ))}
          </div>
          <span className="terminal-label">Сервер</span>
        </div>
      </div>
      <div className="download-stats">
        <span>{pct}%</span>
        <span className="muted">
          {pct >= 100
            ? 'Загрузка завершена'
            : `Осталось ~${left} с · файлов ${sent}/${FILES.length}`}
        </span>
      </div>
      <div className="progress progress--big">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <button
        type="button"
        className={`btn btn--primary btn--big hold-button${holding ? ' hold-button--active' : ''}`}
        {...bind}
      >
        {holding ? 'Передача данных…' : 'Удерживайте для загрузки'}
      </button>
    </div>
  );
}
