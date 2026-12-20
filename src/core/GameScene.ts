import Phaser from 'phaser';
import type { SceneKey } from '../scenes/registry';
import { CREAM, FADE_RGB } from './theme';
import { loadSceneArt } from './loadArt';
import { W, H, fitScreen } from './layout';
import { safeInsets } from './safeArea';

/** Base for the scenes that fade in and out: one place for the fade colour and the fade-then-start sequence. */
export abstract class GameScene extends Phaser.Scene {
  private exiting = false;
  /** The visible part of the screen, in the coordinates HUD objects are placed in (see `fillScreen`). */
  get screenRect(): Phaser.Geom.Rectangle { return this.rect ??= new Phaser.Geom.Rectangle(0, 0, W, H); }
  private rect?: Phaser.Geom.Rectangle;
  /** The part of `screenRect` the status bar and the like do not cover: HUD goes inside it. */
  get safeRect(): Phaser.Geom.Rectangle { return this.safeBox ??= new Phaser.Geom.Rectangle(0, 0, W, H); }
  private safeBox?: Phaser.Geom.Rectangle;
  /** Where the design area sits on the canvas when it is in the middle: for scenes that place the camera themselves. */
  get designOrigin(): { x: number; y: number } { return this.origin ??= { x: 0, y: 0 }; }
  private origin?: { x: number; y: number };
  private watchers: ((view: Phaser.Geom.Rectangle) => void)[] = [];
  private unfill?: () => void;

  /** Load the pictures this scene draws (`sceneArt.ts`). A scene with a `preload()` of its own calls this one too. */
  preload(): void { loadSceneArt(this); }

  /** True once an exit has been taken: check it before changing any state on the way out. */
  protected get leaving(): boolean { return this.exiting; }

  /** Take the one exit a scene gets; false if it is already taken. A second `scene.start` would leave two scenes running. */
  protected claimExit(): boolean {
    if (this.exiting) return false;
    this.exiting = true;
    return true;
  }

  /** Phaser reuses scene objects, so every `create()` must call this (`fadeInScene` does). */
  protected resetExit(): void { this.exiting = false; }

  /** Set the background, fill the screen and fade in. Call first in `create()`. */
  protected fadeInScene(background = CREAM, ms = 300): void {
    this.resetExit();
    this.fillScreen();
    this.cameras.main.setBackgroundColor(background);
    this.cameras.main.fadeIn(ms, ...FADE_RGB);
  }

  /** Use the whole screen instead of letterboxing the W x H design area (`fadeInScene` does this). By default the
   *  camera keeps the design area in the middle of the safe part of the screen, so coordinates stay as designed and
   *  `screenRect` reaches past it (its `x`/`y` are zero or negative). A scene that moves the camera itself calls this
   *  again with `centre: false`, and `screenRect` and `safeRect` are then in canvas coordinates, those of its
   *  `setScrollFactor(0)` objects. The next scene starts over. */
  fillScreen({ centre = true } = {}): void {
    this.unfill?.();
    if (!centre) this.cameras.main.setScroll(0, 0);
    const apply = (): void => {
      const { width, height, safe, origin } = fitScreen(this.scale.parentSize.width, this.scale.parentSize.height, safeInsets());
      // setGameSize comes back here through 'resize'
      if (width !== this.scale.width || height !== this.scale.height) { this.scale.setGameSize(width, height); return; }
      this.origin = origin;
      const dx = centre ? -origin.x : 0, dy = centre ? -origin.y : 0;
      this.screenRect.setTo(dx, dy, width, height);
      this.safeRect.setTo(dx + safe.x, dy + safe.y, safe.width, safe.height);
      if (centre) this.cameras.main.setScroll(dx, dy);
      this.watchers.forEach((watch) => watch(this.screenRect));
    };
    const stop = (): void => {
      this.scale.off('resize', apply);
      this.events.off('shutdown', end);
      this.unfill = undefined;
    };
    const end = (): void => { stop(); this.watchers = []; this.scale.setGameSize(W, H); };
    this.unfill = stop;
    this.scale.on('resize', apply);
    this.events.once('shutdown', end);
    apply();
  }

  /** For a camera that follows something through a world at (x, y, width, height): call instead of `centre: false`
   *  and `setBounds`. A screen bigger than the world in a direction shows the world in its middle. */
  protected followWorld(x: number, y: number, width: number, height: number): void {
    this.fillScreen({ centre: false });
    this.onView((v) => {
      const w = Math.max(width, v.width), h = Math.max(height, v.height);
      this.cameras.main.setBounds(x - (w - width) / 2, y - (h - height) / 2, w, h);
    });
  }

  /** Run `watch` now and whenever the screen changes shape: for what depends on `screenRect` or `safeRect`. */
  onView(watch: (view: Phaser.Geom.Rectangle) => void): void {
    this.watchers.push(watch);
    watch(this.screenRect);
  }

  /** Place a HUD object at design position (x, y), keeping its distance from the nearest edge (or the middle) of `safeRect`. */
  pin<T extends { setPosition(x: number, y: number): unknown }>(o: T, x: number, y: number): T {
    this.onView(() => {
      const v = this.safeRect;
      const at = (p: number, size: number, start: number, length: number): number =>
        p < size * 0.3 ? start + p : p > size * 0.7 ? start + length - (size - p) : start + length / 2 + (p - size / 2);
      o.setPosition(at(x, W, v.x, v.width), at(y, H, v.y, v.height));
    });
    return o;
  }

  /** Fade out, then start scene `key` (a function is called after the fade, for when the target depends on state
   *  that changes meanwhile). Ignored when the scene is already leaving. */
  protected fadeToScene(key: SceneKey | (() => SceneKey), data?: object, ms = 400): void {
    if (!this.claimExit()) return;
    this.cameras.main.fadeOut(ms, ...FADE_RGB);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(typeof key === 'function' ? key() : key, data));
  }
}
