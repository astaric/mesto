import type Phaser from 'phaser';
import { W, H } from './layout';
import { bankStars } from './stages';
import { playing } from './nav';
import { countPlay } from './analytics';
import { sfx } from './sfx';
import { GameScene } from './GameScene';
import { CREAM } from './theme';
import { circleButton, outlined, starRow } from './ui';
import { earn } from './profile';
import { payoutFor } from './stars';
import { text } from './touch';
import { t, type Key } from '../i18n';

/** How long the "well done" banner stays before the scene fades out (a scene with its own wrap-up animation passes more). */
export const WIN_MS = 1400;

/** Base for stage scenes. A scene ends a successful play with `win()`; `finish()` goes back to where the stage was
 *  opened from. Every stage has the ◀ button, so a child can always get out. */
export abstract class StageScene extends GameScene {
  private starKey?: string;

  preload(): void {
    this.starKey = playing(); // the trail may have moved on by the time the last stars are banked
    super.preload();
    if (this.startsPlay()) countPlay(this.sys.settings.key);
  }

  /** Whether opening this scene is a play to count (`analytics.ts`): not for a menu, or a game going on to its next part. */
  protected startsPlay(): boolean { return true; }

  /** Record the stars won in this stage so far (a replay can only improve them). */
  protected bank(stars: number): void { bankStars(this.starKey, stars); }

  /** Leave the stage as won: record the stars and go back. Prefer `win()`. */
  protected finish(stars = 0): void {
    this.bank(stars);
    this.stageWon = true;
    this.goBack();
  }

  /** The one way to celebrate: a banner and the earned stars, one jingle, then `finish()`. */
  protected win(stars: number, opts: { message?: Key; ms?: number; pay?: boolean | number; noStars?: boolean } = {}): void {
    const { message = 'common.bravo', ms = WIN_MS, pay = false, noStars = false } = opts;
    sfx.yay();
    const cx = W / 2, cy = H * 0.3;
    const banner = this.hud.add(outlined(text(this, cx, cy, t(message), 130).setDepth(8000), '#ffffff', 16).setScale(0));
    this.tweens.add({ targets: banner, scale: 1, duration: 300, ease: 'Back.out' });
    // `noStars`: a game with no result to bank (two children playing each other) shows only the banner
    if (!noStars) starRow(this, cx, cy + 230, stars).forEach((s, i) => {
      this.hud.add(s).setDepth(8000).setScale(0);
      this.tweens.add({ targets: s, scale: 0.9, duration: 300, delay: 250 + i * 150, ease: 'Back.out', onStart: () => { if (i < stars) sfx.coin(); } });
    });
    // `pay`: the stage pays coins for its stars (`true`: 2/4/6, a number: exactly that many), shown under them.
    const coins = typeof pay === 'number' ? pay : pay ? payoutFor(stars) : 0;
    if (coins > 0) {
      earn(coins);
      const y = cy + 230 + 190;
      const label = this.hud.add(outlined(text(this, cx + 70, y, `+${coins}`, 110).setDepth(8000)).setScale(0));
      const icon = this.hud.add(this.add.image(cx - 110, y, 'coin').setDepth(8000).setScale(0));
      this.tweens.add({ targets: label, scale: 1, duration: 300, delay: 900, ease: 'Back.out' });
      this.tweens.add({ targets: icon, scale: 0.8, duration: 300, delay: 900, ease: 'Back.out', onStart: () => sfx.coin() });
    }
    this.time.delayedCall(coins > 0 ? Math.max(ms, 2000) : ms, () => this.finish(stars));
  }

  /** What the ◀ button does: back without winning. A scene may bank what it has first. */
  protected onBack(): void { this.goBack(); }

  protected backdrop(color = CREAM): Phaser.GameObjects.Container {
    this.fadeInScene(color);
    return circleButton(this, '◀', () => this.onBack()).setDepth(9000);
  }

  /** Left inset for a HUD that starts in the top-left corner, which the back button covers. */
  protected get hudInset(): number { return 140; }
}
