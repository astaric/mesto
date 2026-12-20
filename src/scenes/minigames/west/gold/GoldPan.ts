import Phaser from 'phaser';
import { W, H, BLEED } from '../../../../core/layout';
import { sfx } from '../../../../core/sfx';
import { text } from '../../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../../core/ui';
import { t } from '../../../../i18n';
import { GoldGame } from './GoldGame';
import { SCOOPS, SHAKE, sandLeft } from './goldLogic';

const PAN = { x: W / 2, y: 920 };
const TOTAL = SCOOPS.reduce((a, b) => a + b, 0);

/** Panning in the river: scoop up sand, shake the pan from side to side until the sand washes out, pick up the gold. */
export class GoldPan extends GoldGame {
  private scoop = 0;
  private got = 0;
  private left = 0;
  private shaken = 0;
  private phase: 'scoop' | 'shake' | 'pick' = 'scoop';
  private pan!: Phaser.GameObjects.Container;
  private sand!: Phaser.GameObjects.Arc;
  private nuggets: Phaser.GameObjects.Image[] = [];
  private hint!: Phaser.GameObjects.Text;
  private goal!: Counter;

  constructor() { super('GoldPan'); }

  create(): void {
    this.scoop = 0; this.got = 0; this.left = 0; this.shaken = 0; this.phase = 'scoop'; this.nuggets = [];
    this.backdrop(0x6ec6ff);
    const g = this.add.graphics();
    g.fillStyle(0xd9bb78).fillRect(-BLEED, 1360, W + 2 * BLEED, H - 1360 + BLEED);
    g.lineStyle(10, 0xbfe8ff);
    for (let i = 0; i < 40; i++) g.lineBetween((i * 397) % W, 420 + ((i * 233) % 900), (i * 397) % W + 90, 420 + ((i * 233) % 900));
    const dish = this.add.image(0, 0, 'west-pan').setScale(1.9);
    this.sand = this.add.circle(0, 0, 250, 0xc9a56b).setVisible(false);
    this.pan = this.add.container(PAN.x, PAN.y, [dish, this.sand]);
    this.goal = counter(this, TOTAL);
    hudTitle(this, t('pan.title'));
    this.hint = outlined(text(this, W / 2, 380, t('pan.scoop'), 70)).setDepth(10);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.phase === 'scoop' && p.worldY > 440) this.fill(); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.phase === 'shake' && p.isDown) this.shake(p); });
  }

  /** A pan full of sand, the gold hidden in it. */
  private fill(): void {
    this.phase = 'shake';
    this.shaken = 0;
    sfx.splash();
    this.sand.setVisible(true).setAlpha(1).setScale(1);
    this.hint.setText(t('pan.shake'));
    const n = SCOOPS[this.scoop];
    this.left = n;
    this.nuggets = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + this.scoop;
      const img = this.add.image(Math.cos(a) * 130, Math.sin(a) * 100, 'gold-nugget').setScale(0.4);
      this.pan.addAt(img, 1); // under the sand
      return img;
    });
  }

  private shake(p: Phaser.Input.Pointer): void {
    const before = Math.floor(this.shaken / 700);
    this.shaken += Math.abs(p.x - p.prevPosition.x);
    this.pan.x = PAN.x + Phaser.Math.Clamp(p.worldX - PAN.x, -260, 260);
    const left = sandLeft(this.shaken);
    this.sand.setAlpha(0.35 + 0.65 * left).setScale(0.3 + 0.7 * left);
    if (Math.floor(this.shaken / 700) === before) return;
    sfx.splash();
    const grain = this.add.circle(this.pan.x + Phaser.Math.Between(-200, 200), PAN.y + 200, 16, 0xc9a56b);
    this.tweens.add({ targets: grain, y: PAN.y + 400, alpha: 0, duration: 500, onComplete: () => grain.destroy() });
    if (this.shaken >= SHAKE) this.reveal();
  }

  private reveal(): void {
    this.phase = 'pick';
    sfx.ding();
    this.sand.setVisible(false);
    this.hint.setText(t('pan.pick'));
    this.tweens.add({ targets: this.pan, x: PAN.x, duration: 250, onComplete: () => {
      for (const img of this.nuggets) img.setInteractive().once('pointerdown', () => this.pick(img));
    } });
  }

  private pick(img: Phaser.GameObjects.Image): void {
    sfx.coin();
    img.destroy();
    this.goal.set(++this.got);
    if (--this.left > 0) return;
    this.scoop++;
    if (this.scoop >= SCOOPS.length) { this.time.delayedCall(400, () => this.win(3, { pay: true })); return; }
    // not at once: the tap that took the last nugget must not scoop again
    this.time.delayedCall(300, () => { this.phase = 'scoop'; this.hint.setText(t('pan.scoop')); });
  }
}
