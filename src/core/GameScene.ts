import Phaser from 'phaser';
import type { SceneKey } from '../scenes/registry';
import { CREAM, FADE_RGB } from './theme';
import { loadSceneArt } from './loadArt';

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

  /** Fade out, then start scene `key` (a function is called after the fade, for when the target depends on state
   *  that changes meanwhile). Ignored when the scene is already leaving. */
  protected fadeToScene(key: SceneKey | (() => SceneKey), data?: object, ms = 400): void {
    if (!this.claimExit()) return;
    this.cameras.main.fadeOut(ms, ...FADE_RGB);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(typeof key === 'function' ? key() : key, data));
  }
}
