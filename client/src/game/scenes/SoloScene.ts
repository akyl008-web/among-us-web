import Phaser from 'phaser';
import {
  distance,
  findRoomAt,
  getVelocity,
  IDLE_INPUT,
  INTERACT_RANGE,
  isMoving,
  moveWithCollision,
  SKYWARD_MAP,
  type PlayerColor,
  type Vector2,
} from '@stellar/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { PlayerSprite } from '../entities/PlayerSprite';
import { KeyboardInput } from '../input/KeyboardInput';
import { NO_PROXIMITY, sameProximity, type Proximity } from '../world/proximity';
import { createShipMap } from '../world/shipMap';
import { TaskMarkers } from '../world/taskMarkers';

export const SOLO_SCENE_KEY = 'SoloScene';

export interface SoloSceneData {
  bridge: GameBridge;
  color: PlayerColor;
  name: string;
}

/**
 * Offline free-roam mode: walk around the ship alone and practise tasks. No server, no roles.
 * Uses exactly the same map, collision and movement code as the online game.
 */
export class SoloScene extends Phaser.Scene {
  private data_!: SoloSceneData;
  private keyboard!: KeyboardInput;
  private player!: PlayerSprite;
  private markers!: TaskMarkers;
  private pos: Vector2 = { x: 0, y: 0 };
  private facing: 1 | -1 = 1;
  private lastRoom: string | null | undefined;
  private activeTasks = new Set<string>();
  private inputLocked = false;
  private proximity: Proximity = NO_PROXIMITY;
  private cleanups: (() => void)[] = [];

  constructor() {
    super(SOLO_SCENE_KEY);
  }

  init(data: SoloSceneData): void {
    this.data_ = data;
  }

  create(): void {
    createShipMap(this);
    this.markers = new TaskMarkers(this);
    const spawn = SKYWARD_MAP.spawns[0]!;
    this.pos = { x: spawn.x, y: spawn.y };
    this.player = new PlayerSprite(this, spawn.x, spawn.y, this.data_.color, this.data_.name, true);
    this.cameras.main.startFollow(this.player.sprite, true, 0.15, 0.15);
    this.keyboard = new KeyboardInput(this);

    const { bridge } = this.data_;
    this.cleanups.push(
      bridge.on('ui:soloTasks', ({ activeIds }) => {
        this.activeTasks = new Set(activeIds);
      }),
      bridge.on('ui:inputLocked', ({ locked }) => {
        this.inputLocked = locked;
      }),
    );
    const cleanup = () => {
      this.cleanups.forEach((fn) => fn());
      this.cleanups = [];
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
    bridge.emit('game:ready', { sceneKey: SOLO_SCENE_KEY });
  }

  override update(_time: number, delta: number): void {
    const input = this.inputLocked ? { ...IDLE_INPUT } : this.keyboard.read();
    const v = getVelocity(input);
    const dt = Math.min(delta, 100) / 1000;
    this.pos = moveWithCollision(SKYWARD_MAP.grid, this.pos, v.x * dt, v.y * dt);
    if (v.x !== 0) this.facing = v.x > 0 ? 1 : -1;
    this.player.update(this.pos.x, this.pos.y, isMoving(input), this.facing, false);
    this.markers.update(this.activeTasks);

    const room = findRoomAt(SKYWARD_MAP, this.pos);
    if (room !== this.lastRoom) {
      this.lastRoom = room;
      this.data_.bridge.emit('game:location', { room });
    }
    this.updateProximity();
  }

  /** Nearest unfinished task within reach → enables the "Use" button in React. */
  private updateProximity(): void {
    let best: (typeof SKYWARD_MAP.tasks)[number] | null = null;
    let bestD = INTERACT_RANGE;
    for (const task of SKYWARD_MAP.tasks) {
      if (!this.activeTasks.has(task.id)) continue;
      const d = distance(this.pos, task);
      if (d <= bestD) {
        best = task;
        bestD = d;
      }
    }
    const next: Proximity = best
      ? {
          use: { kind: 'task', taskId: best.id, title: best.title, type: best.type },
          reportBodyId: null,
          killTargetId: null,
        }
      : NO_PROXIMITY;
    if (!sameProximity(next, this.proximity)) {
      this.proximity = next;
      this.data_.bridge.emit('game:proximity', next);
    }
  }
}
