import Phaser from 'phaser';
import { SKYWARD_MAP } from '@stellar/shared';

const EDGE_MARGIN = 26;
const COLOR = 0xfacc15;

/**
 * Yellow markers over active tasks + arrows at the screen edge pointing to
 * tasks that are off-screen. Used by the online ShipScene and the solo walk.
 */
export class TaskMarkers {
  private readonly markers = new Map<string, Phaser.GameObjects.Container>();
  private readonly arrows = new Map<string, Phaser.GameObjects.Triangle>();

  constructor(private readonly scene: Phaser.Scene) {
    for (const task of SKYWARD_MAP.tasks) {
      const glow = scene.add.circle(0, 0, 26, COLOR, 0.12);
      const ring = scene.add.circle(0, 0, 18).setStrokeStyle(3, COLOR);
      const arrow = scene.add.triangle(0, -36, 0, 0, 16, 0, 8, 12, COLOR);
      const marker = scene.add
        .container(task.x, task.y, [glow, ring, arrow])
        .setDepth(-500)
        .setVisible(false);
      scene.tweens.add({
        targets: arrow,
        y: -28,
        duration: 600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      scene.tweens.add({
        targets: ring,
        scale: 1.25,
        alpha: 0.45,
        duration: 800,
        yoyo: true,
        repeat: -1,
      });
      scene.tweens.add({ targets: glow, scale: 1.4, alpha: 0, duration: 1200, repeat: -1 });
      this.markers.set(task.id, marker);

      const edge = scene.add
        .triangle(0, 0, 0, 14, 8, -10, 16, 14, COLOR)
        .setStrokeStyle(2, 0x0b0e1a)
        .setScrollFactor(0)
        .setDepth(900_000)
        .setVisible(false);
      this.arrows.set(task.id, edge);
    }
  }

  /** Shows markers for `activeIds`; off-screen ones get an edge arrow. */
  update(activeIds: ReadonlySet<string>): void {
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    const cx = cam.width / 2;
    const cy = cam.height / 2;

    for (const task of SKYWARD_MAP.tasks) {
      const active = activeIds.has(task.id);
      this.markers.get(task.id)!.setVisible(active);
      const arrow = this.arrows.get(task.id)!;
      const onScreen = Phaser.Geom.Rectangle.Contains(view, task.x, task.y);
      if (!active || onScreen) {
        arrow.setVisible(false);
        continue;
      }
      // Direction from screen centre to the task, clamped to the screen edge.
      const dx = task.x - (view.x + view.width / 2);
      const dy = task.y - (view.y + view.height / 2);
      const k = Math.min(
        (cx - EDGE_MARGIN) / Math.abs(dx || 1),
        (cy - EDGE_MARGIN) / Math.abs(dy || 1),
      );
      arrow
        .setPosition(cx + dx * k, cy + dy * k)
        .setRotation(Math.atan2(dy, dx) + Math.PI / 2)
        .setVisible(true);
    }
  }
}
