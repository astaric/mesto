import Phaser from 'phaser';
import { H, W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { tapButton } from '../../../core/touch';
import { counter, hudTitle, type Counter, band } from '../../../core/ui';
import { t } from '../../../i18n';
import { ISLAND_GOAL, nextThing, type SeaThing } from './airportLogic';

const SPOTS = [
  { x: 380, y: 980 }, { x: 760, y: 1100 }, { x: 1250, y: 990 }, { x: 1700, y: 1110 }, { x: 560, y: 1280 }, { x: 1480, y: 1330 },
  { x: 250, y: 1250 }, { x: 1830, y: 960 }, { x: 1020, y: 1230 }, { x: 1020, y: 880 },
];

/** The sea island the plane lands on: everything on it comes from the sea. Tap the crabs, shells, starfish, fish and
 *  octopuses as they turn up on the beach. Nothing can go wrong here, so it is always 3 stars. */
export class SeaIsland extends StageScene {
  private goal!: Counter;
  private found = 0;
  private done = false;
  private last: SeaThing | null = null;
  private busy = new Set<number>();
  private homeBtn!: Phaser.GameObjects.Container;
  private flyingHome = false;

  constructor() { super('SeaIsland'); }

  create(): void {
    this.found = 0; this.done = false; this.flyingHome = false; this.last = null; this.busy = new Set();
    this.backdrop(0x6ec6ff);
    band(this, 0, 560, 0xbfe8ff);
    this.add.image(W * 0.25, 220, 'cloud').setScale(1.3).setAlpha(0.9);
    this.add.image(W * 0.75, 300, 'cloud').setScale(1).setAlpha(0.9);
    // the sea all around, with white wave crests, and a big island in the middle of it
    band(this, 540, H - 540, 0x3fa7ff);
    const waves = this.add.graphics().lineStyle(8, 0xffffff, 0.7);
    for (let y = 620; y < H + BLEED; y += 150) for (let x = (y / 150 % 2) * 120 - 6 * 340; x < W + BLEED; x += 340) waves.beginPath().arc(x + 80, y, 60, Math.PI * 1.15, Math.PI * 1.85).strokePath();
    this.add.ellipse(W / 2, 1120, 1960, 840, 0xe0b85a);                       // wet sand edge
    this.add.ellipse(W / 2, 1110, 1880, 780, 0xffe29a);                       // the island
    this.add.ellipse(W / 2, 1110, 2060, 880).setStrokeStyle(10, 0xffffff, 0.6);        // foam ring
    this.add.ellipse(W / 2, 1000, 760, 200, 0xffeeb8, 0.8);                           // a pale dune
    for (const [x, y, sc] of [[300, 880, 0.62], [1750, 860, 0.7], [1000, 800, 0.5]] as const) this.add.image(x, y, 'palm').setOrigin(0.5, 1).setScale(sc).setDepth(y);
    this.add.image(W * 0.9, 640, 'boat').setScale(0.4).setDepth(1);
    const swimmer = this.add.image(120, 680, 'fish').setScale(0.4).setAlpha(0.85).setDepth(1);
    this.tweens.add({ targets: swimmer, x: W - 120, duration: 9000, yoyo: true, repeat: -1, onYoyo: () => swimmer.toggleFlipX() });
    this.goal = counter(this, ISLAND_GOAL);
    hudTitle(this, t('island.title'));
    this.homeBtn = tapButton(this, W / 2, 1390, t('island.home'), () => this.flyHome()).setDepth(900);
    this.spawn();
    this.time.delayedCall(450, () => this.spawn());
  }

  private spawn(): void {
    if (this.done) return;
    const free = SPOTS.map((_, i) => i).filter((i) => !this.busy.has(i));
    const i = free[Math.floor(Math.random() * free.length)];
    this.busy.add(i);
    const kind = nextThing(this.last, Math.random());
    this.last = kind;
    const { x, y } = SPOTS[i];
    const img = this.add.image(x, y, kind).setScale(0).setDepth(5).setInteractive();
    const size = kind === 'octopus' ? 0.45 : kind === 'sea-fish-small' ? 0.9 : 1.1;
    sfx.pop();
    this.tweens.add({ targets: img, scale: size, duration: 250, ease: 'Back.out' });
    img.once('pointerdown', () => {
      img.disableInteractive();
      this.busy.delete(i);
      this.collect(img);
    });
  }

  private collect(img: Phaser.GameObjects.Image): void {
    this.found++;
    this.goal.set(this.found);
    sfx.coin();
    this.tweens.add({ targets: img, y: img.y - 140, scale: img.scale * 1.4, alpha: 0, duration: 350, onComplete: () => img.destroy() });
    if (this.found >= ISLAND_GOAL) {
      // everything is found: the home button pulses and takes the stars along
      this.done = true;
      sfx.yay();
      this.tweens.add({ targets: this.homeBtn, scale: 1.12, duration: 400, yoyo: true, repeat: -1 });
      return;
    }
    this.time.delayedCall(350, () => this.spawn());
  }

  /** The plane takes you home: with everything found that is a win, earlier it is the same as ◀. */
  private flyHome(): void {
    if (this.flyingHome) return;
    this.flyingHome = true;
    sfx.whoosh();
    this.tweens.killTweensOf(this.homeBtn);
    const plane = this.add.image(this.screenRect.x - 400, 1200, 'plane').setScale(1.3).setDepth(950).setAngle(-8);
    this.tweens.add({
      targets: plane, x: this.screenRect.right + 500, y: 300, duration: 1600, ease: 'Quad.in',
      onComplete: () => (this.found >= ISLAND_GOAL ? this.win(3) : this.onBack()),
    });
  }
}
