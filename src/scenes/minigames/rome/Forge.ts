import Phaser from 'phaser';
import { W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { HEAT, HITS, SEGMENTS, SWORDS, forged, heatUp, newBlade, strike, type Blade } from './forgeLogic';

const BLADE_X = 560;
const BLADE_Y = 860;
const SEG_W = 190;
const COLD = Phaser.Display.Color.ValueToColor(0x9aa3b2);
const HOT = Phaser.Display.Color.ValueToColor(0xff6a1f);

/** At the smith's: heat the iron in the fire, hammer each piece of the blade flat, and again, until the sword is done. */
export class Forge extends StageScene {
  private blade!: Blade;
  private made = 0;
  private misses = 0;
  private busy = false;
  private goal!: Counter;
  private gfx!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;

  constructor() { super('Forge'); }

  create(): void {
    this.made = 0; this.misses = 0; this.busy = false;
    this.blade = newBlade();
    this.backdrop(0x8d7b6a);
    const g = this.add.graphics();
    g.fillStyle(0x5c4a3a).fillRect(-BLEED, 1300, W + 2 * BLEED, 236 + BLEED);
    // the anvil under the blade
    g.fillStyle(0x4a5060).fillRoundedRect(BLADE_X - 90, BLADE_Y + 80, SEGMENTS * SEG_W + 120, 110, 30).fillRect(900, BLADE_Y + 180, 300, 210).fillRect(800, BLADE_Y + 380, 500, 90);
    g.lineStyle(8, INK).strokeRoundedRect(BLADE_X - 90, BLADE_Y + 80, SEGMENTS * SEG_W + 120, 110, 30);
    const fire = this.add.image(260, 1230, 'rome-furnace').setInteractive();
    fire.on('pointerdown', () => this.heat(fire));
    this.gfx = this.add.graphics().setDepth(5);
    for (let i = 0; i < SEGMENTS; i++) {
      this.add.zone(BLADE_X + i * SEG_W + SEG_W / 2, BLADE_Y, SEG_W, 320).setInteractive().on('pointerdown', () => this.hit(i));
    }
    this.goal = counter(this, SWORDS);
    hudTitle(this, t('forge.title'));
    this.hint = outlined(text(this, W / 2, 440, '', 70)).setDepth(10);
    this.say('forge.heat');
    this.draw();
  }

  private say(key: 'forge.heat' | 'forge.hammer'): void { this.hint.setText(t(key)); }

  private heat(fire: Phaser.GameObjects.Image): void {
    if (this.busy) return;
    heatUp(this.blade);
    sfx.sizzle();
    this.tweens.add({ targets: fire, scale: 1.12, duration: 150, yoyo: true });
    this.say('forge.hammer');
    this.draw();
  }

  private hit(i: number): void {
    if (this.busy) return;
    const r = strike(this.blade, i);
    if (r === 'done') return;
    if (r === 'cold') { this.misses++; sfx.click(); this.say('forge.heat'); return; }
    const x = BLADE_X + i * SEG_W + SEG_W / 2;
    sfx.chop();
    const hammer = this.add.image(x + 60, BLADE_Y - 190, 'rome-hammer').setDepth(8).setAngle(30);
    this.tweens.add({ targets: hammer, angle: -30, y: BLADE_Y - 110, duration: 90, yoyo: true, onComplete: () => hammer.destroy() });
    for (let s = 0; s < 6; s++) {
      const spark = this.add.circle(x, BLADE_Y, 9, 0xffe27a).setDepth(7);
      this.tweens.add({ targets: spark, x: x + Phaser.Math.Between(-160, 160), y: BLADE_Y - Phaser.Math.Between(40, 220), alpha: 0, duration: 380, onComplete: () => spark.destroy() });
    }
    if (this.blade.heat === 0) this.say('forge.heat');
    this.draw();
    if (forged(this.blade)) this.finishSword();
  }

  /** Each piece gets flatter and longer with every blow; the colour shows the heat. */
  private draw(): void {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(COLD, HOT, HEAT, this.blade.heat);
    const color = Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    const g = this.gfx.clear();
    this.blade.hits.forEach((h, i) => {
      const height = 150 - (h / HITS) * 80;
      const x = BLADE_X + i * SEG_W;
      g.fillStyle(color).fillRect(x, BLADE_Y + 80 - height, SEG_W, height);
      g.lineStyle(6, h >= HITS ? 0x2faa4a : INK).strokeRect(x, BLADE_Y + 80 - height, SEG_W, height);
    });
    // the point and the handle
    const end = BLADE_X + SEGMENTS * SEG_W;
    g.fillStyle(color).fillTriangle(end, BLADE_Y + 10, end + 110, BLADE_Y + 45, end, BLADE_Y + 80);
    g.fillStyle(0x7a4a2a).fillRect(BLADE_X - 150, BLADE_Y + 20, 150, 56).fillStyle(0xffd23f).fillRect(BLADE_X - 26, BLADE_Y - 40, 40, 150);
  }

  private finishSword(): void {
    this.busy = true;
    this.made++;
    this.time.delayedCall(250, () => {
      sfx.ding();
      this.goal.set(this.made);
      const sword = this.add.image(W / 2, 700, 'roman-sword').setDepth(9).setScale(0.2);
      this.tweens.add({ targets: sword, scale: 1.6, duration: 450, ease: 'Back.out' });
      this.tweens.add({ targets: sword, x: W - 120 - (this.made - 1) * 130, y: 420, scale: 0.6, delay: 800, duration: 500 });
      this.time.delayedCall(1400, () => {
        if (this.made >= SWORDS) { this.win(starsFor(this.misses), { pay: true }); return; }
        this.blade = newBlade();
        this.busy = false;
        this.say('forge.heat');
        this.draw();
      });
    });
  }
}
