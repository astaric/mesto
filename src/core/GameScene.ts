import Phaser from 'phaser';
import type { SceneKey } from '../scenes/registry';
import { CREAM, FADE_RGB } from './theme';
import { loadSceneArt } from './loadArt';
import { W, H, fitScreen } from './layout';
import { safeInsets } from './safeArea';
import { Hud } from './hud';
import { switchScene } from './openScene';
import { leave, type Place } from './nav';

/** Base for the scenes that fade in and out: the screen they fill, their HUD layer (`hud`), and one place for the fade
 *  colour and the fade-then-start sequence.
 *
 *  One object is one play: a scene is never started a second time, another play gets a new object (`openScene.ts`). So
 *  field initialisers are the state a play starts from, and another scene is opened only with `fadeToScene`, `switchTo`
 *  or `reopen`, never with Phaser's `scene.start` or `scene.restart`. */
export abstract class GameScene extends Phaser.Scene {
  private played = false;
  private exiting = false;
  /** The visible part of the screen in design coordinates: `x`/`y` are zero or negative, as the screen reaches past the
   *  design area. It is where HUD objects are, and in a scene whose camera stands still, world objects too. */
  get screenRect(): Phaser.Geom.Rectangle { return this.rect ??= new Phaser.Geom.Rectangle(0, 0, W, H); }
  private rect?: Phaser.Geom.Rectangle;
  /** The part of `screenRect` the status bar and the like do not cover: HUD goes inside it. */
  get safeRect(): Phaser.Geom.Rectangle { return this.safeBox ??= new Phaser.Geom.Rectangle(0, 0, W, H); }
  private safeBox?: Phaser.Geom.Rectangle;
  /** The layer for everything that stays on the screen. There from `fillScreen` on (so after `fadeInScene`). */
  get hud(): Hud { return this.hudLayer!; }
  private hudLayer?: Hud;
  private watchers: ((view: Phaser.Geom.Rectangle) => void)[] = [];
  private unfill?: () => void;

  /** Load the pictures this scene draws (`sceneArt.ts`). A scene with a `preload()` of its own calls this one too. */
  preload(): void {
    // the fields hold what the last play left in them
    if (this.played) throw new Error(`${this.sys.settings.key} was started again: open scenes with switchTo() or fadeToScene()`);
    this.played = true;
    loadSceneArt(this);
  }

  /** True once an exit has been taken: check it before changing any state on the way out. */
  protected get leaving(): boolean { return this.exiting; }

  /** Take the one exit a scene gets; false if it is already taken. A second `scene.start` would leave two scenes running. */
  protected claimExit(): boolean {
    if (this.exiting) return false;
    this.exiting = true;
    return true;
  }

  /** Set the background, fill the screen and fade in. Call first in `create()`. */
  protected fadeInScene(background = CREAM, ms = 300): void {
    this.fillScreen();
    this.cameras.main.setBackgroundColor(background);
    this.hud.camera.fadeIn(ms, ...FADE_RGB); // the camera on top: it covers the world too
  }

  /** Use the whole screen instead of letterboxing the W x H design area, and set up the HUD (`fadeInScene` does this). By
   *  default the camera keeps the design area in the middle of the safe part of the screen, so coordinates stay as
   *  designed. A scene that moves the camera itself calls this again with `centre: false`, or `followWorld`. */
  fillScreen({ centre = true } = {}): void {
    this.unfill?.();
    this.hudLayer ??= new Hud(this);
    if (!centre) this.cameras.main.setScroll(0, 0);
    const apply = (): void => {
      const { width, height, safe, origin } = fitScreen(this.scale.parentSize.width, this.scale.parentSize.height, safeInsets());
      // setGameSize comes back here through 'resize'
      if (width !== this.scale.width || height !== this.scale.height) { this.scale.setGameSize(width, height); return; }
      const dx = -origin.x, dy = -origin.y;
      this.screenRect.setTo(dx, dy, width, height);
      this.safeRect.setTo(dx + safe.x, dy + safe.y, safe.width, safe.height);
      this.hud.camera.setSize(width, height).setScroll(dx, dy);
      if (centre) this.cameras.main.setScroll(dx, dy);
      this.watchers.forEach((watch) => watch(this.screenRect));
    };
    const stop = (): void => {
      this.scale.off('resize', apply);
      this.events.off('shutdown', end);
      this.unfill = undefined;
    };
    const end = (): void => { stop(); this.scale.setGameSize(W, H); };
    this.unfill = stop;
    this.scale.on('resize', apply);
    this.events.once('shutdown', end);
    apply();
  }

  /** For a camera that follows something through a world at (x, y, width, height): call instead of `centre: false`
   *  and `setBounds`. */
  protected followWorld(x: number, y: number, width: number, height: number): void {
    this.fillScreen({ centre: false });
    this.onView(() => this.boundWorld(x, y, width, height));
  }

  /** Keep the camera inside a world at (x, y, width, height). A screen bigger than the world in a direction shows the
   *  world in its middle. */
  protected boundWorld(x: number, y: number, width: number, height: number): void {
    const w = Math.max(width, this.screenRect.width), h = Math.max(height, this.screenRect.height);
    this.cameras.main.setBounds(x - (w - width) / 2, y - (h - height) / 2, w, h);
  }

  /** Stand the camera over the design area, `dx` to the side of it: for a camera that is not centred by `fillScreen`. */
  protected centreCamera(dx = 0): void {
    this.cameras.main.setScroll(this.screenRect.x + dx, this.screenRect.y);
  }

  /** Run `watch` now and whenever the screen changes shape: for what depends on `screenRect` or `safeRect`. */
  onView(watch: (view: Phaser.Geom.Rectangle) => void): void {
    this.watchers.push(watch);
    watch(this.screenRect);
  }

  /** Go to scene `key` at once (from the next frame), with `data` for its `init` and `create`. No guard of its own: take
   *  the exit first (`claimExit`), or use `fadeToScene`. */
  protected switchTo(key: SceneKey, data?: object): void {
    switchScene(this.game, this.sys.settings.key, key, data);
  }

  /** Start this scene over, with `data`: for a screen that is rebuilt after a tap. Ignored when already leaving. */
  protected reopen(data?: object): void {
    if (this.claimExit()) this.switchTo(this.sys.settings.key as SceneKey, data);
  }

  /** Fade out, then go to scene `key` (a function is called after the fade, for when the place depends on state
   *  that changes meanwhile). Ignored when the scene is already leaving. */
  protected fadeToScene(key: SceneKey | (() => Place), data?: object, ms = 400): void {
    if (!this.claimExit()) return;
    this.hud.camera.fadeOut(ms, ...FADE_RGB);
    this.hud.camera.once('camerafadeoutcomplete', () => {
      const to = typeof key === 'function' ? key() : { scene: key, data };
      this.switchTo(to.scene, to.data);
    });
  }

  /** Open a game from this screen, to come back here when it is done: `open` is `openStage()`, `openFromMap()` or a
   *  `visit()` (`nav.ts`). It is not called when the scene is already leaving. */
  protected openGame(open: () => Place, ms?: number): void {
    if (this.leaving) return;
    const to = open();
    this.fadeToScene(to.scene, to.data, ms);
  }

  /** Set once the game on this screen has been won: going back then counts as that (see `Visit.won`). */
  protected stageWon = false;

  /** Go back where this screen was opened from. */
  protected goBack(ms?: number): void { this.fadeToScene(() => leave(this.stageWon), undefined, ms); }
}
