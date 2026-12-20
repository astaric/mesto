import Phaser from 'phaser';
import { W } from '../../../../core/layout';
import { sfx } from '../../../../core/sfx';
import { counter, hudTitle, outlined, type Counter } from '../../../../core/ui';
import { text } from '../../../../core/touch';
import { t } from '../../../../i18n';
import { GoldGame } from './GoldGame';
import { DIG, digStep, newDig, type Cell } from './goldLogic';

const CELL = 140;
const LEFT = (W - DIG.cols * CELL) / 2;
const TOP = 330;
const STEP_MS = 220;
const COLOR: Record<Cell, number> = { empty: 0x3a281c, dirt: 0x9a6a3e, gold: 0x9a6a3e, rock: 0x7d7d85 };

const cx = (i: number): number => LEFT + (i % DIG.cols) * CELL + CELL / 2;
const cy = (i: number): number => TOP + Math.floor(i / DIG.cols) * CELL + CELL / 2;

/** Under ground: hold a finger where to dig. Fill the bag and carry the gold back up to the top. */
export class GoldDig extends GoldGame {
  private cells: Cell[] = [];
  private tiles: Phaser.GameObjects.Rectangle[] = [];
  private glints: (Phaser.GameObjects.Image | null)[] = [];
  private at = DIG.start;
  private bag = 0;
  private saved = 0;
  private done = false;
  private nextAt = 0;
  private miner!: Phaser.GameObjects.Image;
  private bagLabel!: Phaser.GameObjects.Text;
  private goal!: Counter;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() { super('GoldDig'); }

  create(): void {
    this.at = DIG.start; this.bag = 0; this.saved = 0; this.done = false; this.nextAt = 0;
    this.backdrop(0xbfe3ff);
    this.cells = newDig(Math.random);
    this.tiles = this.cells.map((c, i) => {
      const color = i < DIG.cols ? 0xbfe3ff : COLOR[c];
      return this.add.rectangle(cx(i), cy(i), CELL, CELL, color).setStrokeStyle(i < DIG.cols ? 0 : 3, 0x6b4a32);
    });
    this.add.rectangle(W / 2, TOP + CELL, DIG.cols * CELL, 14, 0x4f9a55);
    this.glints = this.cells.map((c, i) => (c === 'gold' ? this.add.image(cx(i), cy(i), 'gold-nugget').setScale(0.22) : null));
    this.miner = this.add.image(cx(this.at), cy(this.at), 'west-miner').setScale(0.42).setDepth(5);
    this.bagLabel = outlined(text(this, 0, 0, '', 56)).setDepth(6);
    this.goal = counter(this, DIG.goal);
    hudTitle(this, t('dig.title'));
    this.keys = this.input.keyboard?.createCursorKeys();
    this.carry();
  }

  private carry(): void {
    this.bagLabel.setText(`${this.bag}/${DIG.bag}`).setPosition(this.miner.x, this.miner.y - 90).setColor(this.bag >= DIG.bag ? '#ffd23f' : '#ffffff');
  }

  /** The direction asked for: the arrow keys, or from the miner towards the finger. */
  private heading(): [number, number] | null {
    const k = this.keys;
    if (k?.left.isDown) return [-1, 0];
    if (k?.right.isDown) return [1, 0];
    if (k?.up.isDown) return [0, -1];
    if (k?.down.isDown) return [0, 1];
    const p = this.input.activePointer;
    if (!p.isDown || p.worldY < 220) return null;
    const dx = p.worldX - cx(this.at), dy = p.worldY - cy(this.at);
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL / 2) return null;
    return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  }

  update(time: number): void {
    if (this.done || this.leaving || time < this.nextAt) return;
    const d = this.heading();
    if (!d) return;
    const to = digStep(this.at, d[0], d[1]);
    if (to === null) return;
    this.nextAt = time + STEP_MS;
    const cell = this.cells[to];
    if (cell === 'rock') { sfx.click(); return; }
    if (cell === 'gold' && this.bag >= DIG.bag) { sfx.boing(); return; } // the bag is full: take it up first
    if (cell === 'dirt') sfx.chop();
    if (cell === 'gold') { sfx.coin(); this.bag++; this.glints[to]?.destroy(); }
    if (cell !== 'empty') { this.cells[to] = 'empty'; this.tiles[to].setFillStyle(COLOR.empty); }
    this.at = to;
    if (d[0] !== 0) this.miner.setFlipX(d[0] < 0);
    this.tweens.add({ targets: this.miner, x: cx(to), y: cy(to), duration: STEP_MS - 30, onUpdate: () => this.carry() });
    this.carry();
    if (to < DIG.cols && this.bag > 0) this.deliver();
  }

  private deliver(): void {
    sfx.ding();
    this.saved += this.bag;
    this.bag = 0;
    this.carry();
    this.goal.set(Math.min(this.saved, DIG.goal));
    if (this.saved >= DIG.goal) { this.done = true; this.time.delayedCall(400, () => this.win(3, { pay: true })); }
  }
}
