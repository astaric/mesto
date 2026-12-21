import Phaser from 'phaser';
import { W, H } from './layout';
import type { GameScene } from './GameScene';

/** The layer of a scene that stays on the screen while the world under it scrolls, zooms or shakes: `scene.hud`.
 *
 *  It has a camera of its own, on top of the scene's, so what is on it is laid out in design coordinates (the design area
 *  in the middle of the safe part of the screen, as `screenRect` and `safeRect` are) whatever the world camera does. It is
 *  drawn over everything in the world (depth sorts it within the layer), a tap on something interactive on it does not
 *  reach the world, and the scene's fades cover it. It lives and dies with one run of the scene. */
export class Hud {
  readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly layer: Phaser.GameObjects.Layer;

  constructor(private readonly scene: GameScene) {
    const { cameras, scale, events, children } = scene;
    this.camera = cameras.add(0, 0, scale.width, scale.height);
    this.layer = scene.add.layer();
    this.layer.cameraFilter = cameras.main.id;

    // the HUD camera sees only the layer: everything else that is on the display list itself is hidden from it (what is
    // inside a container or a layer goes with its parent, so it is left alone, and unhidden when it moves into one)
    const bit = this.camera.id;
    const hide = (o: Phaser.GameObjects.GameObject): void => { if (o.displayList === children && o !== this.layer) o.cameraFilter |= bit; };
    const show = (o: Phaser.GameObjects.GameObject): void => { o.cameraFilter &= ~bit; };
    children.list.forEach(hide);
    events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, hide);
    events.on(Phaser.Scenes.Events.REMOVED_FROM_SCENE, show);
    events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, hide);
      events.off(Phaser.Scenes.Events.REMOVED_FROM_SCENE, show);
    });
  }

  /** Put an object on the HUD, at the position it has, in design coordinates. */
  add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.layer.add(o);
    return o;
  }

  /** Put an object on the HUD at design position (x, y), keeping its distance from the nearest edge (or the middle) of
   *  `safeRect`, also after a rotation. */
  pin<T extends Phaser.GameObjects.GameObject & { setPosition(x: number, y: number): unknown }>(o: T, x: number, y: number): T {
    this.add(o);
    this.scene.onView(() => {
      const v = this.scene.safeRect;
      const at = (p: number, size: number, start: number, length: number): number =>
        p < size * 0.3 ? start + p : p > size * 0.7 ? start + length - (size - p) : start + length / 2 + (p - size / 2);
      o.setPosition(at(x, W, v.x, v.width), at(y, H, v.y, v.height));
    });
    return o;
  }

  /** Where a pointer is on the HUD (`p.worldX`/`worldY` are where it is in the world). */
  point(p: Phaser.Input.Pointer): { x: number; y: number } {
    const view = this.scene.screenRect;
    return { x: p.x + view.x, y: p.y + view.y };
  }

  /** Where the world point (x, y) is seen on the HUD, for something that flies from the world to a counter. */
  fromWorld(x: number, y: number): { x: number; y: number } {
    const cam = this.scene.cameras.main, view = this.scene.screenRect;
    return { x: (x - cam.scrollX) + view.x, y: (y - cam.scrollY) + view.y };
  }
}
