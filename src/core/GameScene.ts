import Phaser from 'phaser';
import type { SceneKey } from '../scenes/registry';
import { CREAM, FADE_RGB } from './theme';
import { loadSceneArt } from './loadArt';
import { W, H, viewSize } from './layout';

/** Base for the scenes that fade in and out: one place for the fade colour and the fade-then-start sequence. */
export abstract class GameScene extends Phaser.Scene {
  private exiting = false;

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

  /** Set the background and fade in. Call first in `create()`. */
  protected fadeInScene(background = CREAM, ms = 300): void {
    this.resetExit();
    this.cameras.main.setBackgroundColor(background);
    this.cameras.main.fadeIn(ms, ...FADE_RGB);
  }

  /** Use the whole screen instead of letterboxing the W x H design area. Returns the visible rectangle, updated in
   *  place on every resize; `layout` runs now and after each resize, to stretch backgrounds and re-place corner HUD.
   *  By default the camera keeps the design area in the middle, so the visible rectangle is in design coordinates
   *  (its `x`/`y` are zero or negative). A scene that moves the camera itself passes `centre: false` and reads only the
   *  size. The next scene gets the W x H canvas back. */
  protected fillScreen(layout: (view: Phaser.Geom.Rectangle) => void = () => {}, { centre = true } = {}): Phaser.Geom.Rectangle {
    const view = new Phaser.Geom.Rectangle(0, 0, W, H);
    const apply = (): void => {
      const { width, height } = viewSize(this.scale.parentSize.width, this.scale.parentSize.height);
      // setGameSize comes back here through 'resize'
      if (width !== this.scale.width || height !== this.scale.height) { this.scale.setGameSize(width, height); return; }
      view.setTo((W - width) / 2, (H - height) / 2, width, height);
      if (centre) this.cameras.main.setScroll(view.x, view.y);
      layout(view);
    };
    this.scale.on('resize', apply);
    this.events.once('shutdown', () => {
      this.scale.off('resize', apply);
      this.scale.setGameSize(W, H);
    });
    apply();
    return view;
  }

  /** Fade out, then start scene `key` (a function is called after the fade, for when the target depends on state
   *  that changes meanwhile). Ignored when the scene is already leaving. */
  protected fadeToScene(key: SceneKey | (() => SceneKey), data?: object, ms = 400): void {
    if (!this.claimExit()) return;
    this.cameras.main.fadeOut(ms, ...FADE_RGB);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(typeof key === 'function' ? key() : key, data));
  }
}
