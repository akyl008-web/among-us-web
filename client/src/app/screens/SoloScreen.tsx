import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { SKYWARD_MAP, type PlayerColor } from '@stellar/shared';
import { createGameBridge } from '../../game/bridge/GameBridge';
import { NO_PROXIMITY, type Proximity, type UseTarget } from '../../game/world/proximity';
import { sfx } from '../tasks/sfx';
import { TaskModal } from '../tasks/TaskModal';

const PhaserGame = lazy(() => import('../../game/PhaserGame'));

const TASKS_PER_WALK = 5;
type TaskTarget = Extract<UseTarget, { kind: 'task' }>;

/** Dev helper for designers/QA: `?task=med-scan` opens that mini-game right away. */
function taskFromUrl(): TaskTarget | null {
  if (!import.meta.env.DEV) return null;
  const id = new URLSearchParams(window.location.search).get('task');
  const task = SKYWARD_MAP.tasks.find((t) => t.id === id);
  return task ? { kind: 'task', taskId: task.id, title: task.title, type: task.type } : null;
}

function pickTasks(): string[] {
  return [...SKYWARD_MAP.tasks]
    .sort(() => Math.random() - 0.5)
    .slice(0, TASKS_PER_WALK)
    .map((t) => t.id);
}

interface Props {
  name: string;
  color: PlayerColor;
  onExit: () => void;
}

/**
 * Offline walk around the ship with practice tasks — for demos.
 * Works even without the server: the same map, movement and mini-games as online.
 */
export function SoloScreen({ name, color, onExit }: Props) {
  const bridge = useMemo(() => createGameBridge(), []);
  const start = useMemo(
    () => ({ mode: 'solo' as const, bridge, name, color }),
    [bridge, name, color],
  );
  const [room, setRoom] = useState<string | null>(null);
  const [proximity, setProximity] = useState<Proximity>(NO_PROXIMITY);
  const [taskIds, setTaskIds] = useState(pickTasks);
  const [done, setDone] = useState<string[]>([]);
  const [openTask, setOpenTask] = useState<TaskTarget | null>(taskFromUrl);
  const [startedAt, setStartedAt] = useState(() => performance.now());
  const [finishedIn, setFinishedIn] = useState<number | null>(null);

  const activeIds = useMemo(() => taskIds.filter((id) => !done.includes(id)), [taskIds, done]);

  useEffect(() => {
    const offLoc = bridge.on('game:location', ({ room: r }) => setRoom(r));
    const offProx = bridge.on('game:proximity', setProximity);
    // Phaser may boot after React: re-send the task list once the scene is ready.
    const offReady = bridge.on('game:ready', () => bridge.emit('ui:soloTasks', { activeIds }));
    return () => {
      offLoc();
      offProx();
      offReady();
    };
  }, [bridge, activeIds]);

  useEffect(() => {
    bridge.emit('ui:soloTasks', { activeIds });
  }, [bridge, activeIds]);

  useEffect(() => {
    bridge.emit('ui:inputLocked', { locked: openTask !== null });
  }, [bridge, openTask]);

  const activate = useCallback(() => {
    if (proximity.use?.kind === 'task' && !openTask) {
      sfx.click();
      setOpenTask(proximity.use);
    }
  }, [openTask, proximity.use]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (openTask) return; // the task window handles Esc itself
      const key = e.key.toLowerCase();
      if (key === 'escape') onExit();
      else if ((key === 'e' || key === 'у') && !e.repeat) activate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activate, onExit, openTask]);

  const complete = (taskId: string) => {
    if (!taskIds.includes(taskId)) {
      setOpenTask(null); // a ?task= preview outside the current list
      return;
    }
    const next = [...done, taskId];
    setDone(next);
    setOpenTask(null);
    if (taskIds.every((id) => next.includes(id))) setFinishedIn(performance.now() - startedAt);
  };

  const restart = () => {
    setTaskIds(pickTasks());
    setDone([]);
    setFinishedIn(null);
    setStartedAt(performance.now());
  };

  const progress = done.length / taskIds.length;
  const info = (id: string) => SKYWARD_MAP.tasks.find((t) => t.id === id);

  return (
    <div className="game-screen">
      <div className="game-stage">
        <Suspense fallback={<div className="game-loading">Загрузка корабля…</div>}>
          <PhaserGame start={start} />
        </Suspense>

        <div className="hud">
          <div className="hud-top">
            <div className="hud-progress panel panel--compact">
              <span>
                Тренировка: {done.length} / {taskIds.length} заданий
              </span>
              <div className="progress">
                <div
                  className="progress-fill progress-fill--ok"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
            <div className="role-chip">
              Прогулка <span className="muted">· {room ?? 'Коридор'}</span>
            </div>
          </div>

          <aside className="task-list panel panel--compact">
            <h3>Задания</h3>
            <ul>
              {taskIds.map((id) => (
                <li key={id} className={done.includes(id) ? 'done' : ''}>
                  {info(id)?.room}: {info(id)?.title}
                </li>
              ))}
            </ul>
            <p className="hint">
              Идите к жёлтым маркерам (стрелки у края экрана), нажмите <kbd>E</kbd>.
            </p>
          </aside>

          <div className="actions">
            <button type="button" className="action action--ghost" onClick={onExit}>
              В меню <kbd>Esc</kbd>
            </button>
            <button
              type="button"
              className="action action--use"
              disabled={!proximity.use}
              onClick={activate}
            >
              Задание <kbd>E</kbd>
            </button>
          </div>

          {finishedIn !== null && (
            <div className="solo-finish panel">
              <h2>Все задания выполнены!</h2>
              <p className="muted">
                Время: {Math.floor(finishedIn / 60000)}:
                {String(Math.floor((finishedIn % 60000) / 1000)).padStart(2, '0')}
              </p>
              <div className="row">
                <button type="button" className="btn btn--primary" onClick={restart}>
                  Новые задания
                </button>
                <button type="button" className="btn btn--ghost" onClick={onExit}>
                  В меню
                </button>
              </div>
            </div>
          )}
        </div>

        {openTask && (
          <TaskModal
            taskId={openTask.taskId}
            title={openTask.title}
            type={openTask.type}
            room={info(openTask.taskId)?.room ?? ''}
            playerName={name}
            playerColor={color}
            onSubmit={async () => {}}
            onCancel={() => setOpenTask(null)}
            onCompleted={() => complete(openTask.taskId)}
          />
        )}
      </div>
    </div>
  );
}
