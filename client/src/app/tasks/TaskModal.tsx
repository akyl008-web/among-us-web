import { useCallback, useEffect, useRef, useState } from 'react';
import { TASK_MIN_DURATION_MS, type PlayerColor, type TaskType } from '@stellar/shared';
import { errorText } from '../../net/errors';
import { DownloadTask } from './games/DownloadTask';
import { FuelTask } from './games/FuelTask';
import { NumbersTask } from './games/NumbersTask';
import { RadarTask } from './games/RadarTask';
import { ScanTask } from './games/ScanTask';
import { SimonTask } from './games/SimonTask';
import { WiresTask } from './games/WiresTask';
import { sfx } from './sfx';
import { VARIANT_HINT, variantFor, type TaskVariant } from './taskCatalog';
import { TaskIcon } from './TaskIcon';

interface Props {
  taskId: string;
  title: string;
  room: string;
  type: TaskType;
  playerName: string;
  playerColor: PlayerColor;
  /** Confirms completion (server in online mode, local state in solo mode). */
  onSubmit: () => Promise<void>;
  /** Player closed the window without finishing. */
  onCancel: () => void;
  /** Called after the success animation once the completion is confirmed. */
  onCompleted: () => void;
}

type Phase = 'playing' | 'success' | 'error';
const SUCCESS_ANIMATION_MS = 1100;

/**
 * Mini-game window: shared frame + the concrete game for this task.
 * Never submits faster than the server's anti-cheat minimum for the task type.
 */
export function TaskModal(props: Props) {
  const { taskId, title, room, type, playerName, playerColor, onSubmit, onCancel, onCompleted } =
    props;
  const [startedAt] = useState(() => performance.now());
  const [phase, setPhase] = useState<Phase>('playing');
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => sfx.isMuted());
  const finishing = useRef(false);
  const variant = variantFor(taskId, type);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    setPhase('success');
    sfx.success();
    const minWait = TASK_MIN_DURATION_MS[type] + 150 - (performance.now() - startedAt);
    try {
      await Promise.all([
        new Promise((r) => window.setTimeout(r, Math.max(minWait, 0))).then(onSubmit),
        new Promise((r) => window.setTimeout(r, SUCCESS_ANIMATION_MS)),
      ]);
      onCompleted();
    } catch (err) {
      setPhase('error');
      setError(errorText(err));
      sfx.error();
    }
  }, [onCompleted, onSubmit, startedAt, type]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase !== 'success') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel, phase]);

  const toggleSound = () => {
    sfx.setMuted(!muted);
    setMuted(!muted);
  };

  const done = () => void finish();

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`modal task-modal task-modal--${variant}`}>
        <header className="task-header">
          <span className="task-icon">
            <TaskIcon variant={variant} />
          </span>
          <div className="task-heading">
            <h2>{title}</h2>
            <span className="task-room">{room}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleSound}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          >
            <SpeakerIcon muted={muted} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            aria-label="Закрыть"
            disabled={phase === 'success'}
          >
            ×
          </button>
        </header>
        <p className="task-hint">{VARIANT_HINT[variant]}</p>

        <div className="task-stage">
          <Game variant={variant} onDone={done} playerName={playerName} playerColor={playerColor} />
          {phase === 'success' && (
            <div className="task-success" aria-live="polite">
              <svg viewBox="0 0 52 52" className="check">
                <circle cx="26" cy="26" r="24" />
                <path d="M14 27 l8 8 l16 -18" />
              </svg>
              <strong>Выполнено!</strong>
            </div>
          )}
          {phase === 'error' && (
            <div className="task-success task-success--error">
              <strong>{error}</strong>
              <button type="button" className="btn" onClick={onCancel}>
                Закрыть
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Game({
  variant,
  onDone,
  playerName,
  playerColor,
}: {
  variant: TaskVariant;
  onDone: () => void;
  playerName: string;
  playerColor: PlayerColor;
}) {
  switch (variant) {
    case 'wires':
      return <WiresTask onDone={onDone} />;
    case 'scan':
      return <ScanTask onDone={onDone} name={playerName} color={playerColor} />;
    case 'download':
      return <DownloadTask onDone={onDone} />;
    case 'fuel':
      return <FuelTask onDone={onDone} />;
    case 'radar':
      return <RadarTask onDone={onDone} />;
    case 'numbers':
      return <NumbersTask onDone={onDone} />;
    case 'simon':
      return <SimonTask onDone={onDone} />;
  }
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {muted ? (
        <path d="M17 9l5 6M22 9l-5 6" />
      ) : (
        <path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" />
      )}
    </svg>
  );
}
