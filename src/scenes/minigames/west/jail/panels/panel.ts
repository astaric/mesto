import type Phaser from 'phaser';
import { sfx } from '../../../../../core/sfx';
import { INK } from '../../../../../core/theme';
import { text } from '../../../../../core/touch';
import { t, type Key } from '../../../../../i18n';

/** What a puzzle's screen works with. Everything is drawn into `panel`, around its middle. */
export interface Ctx {
  scene: Phaser.Scene;
  panel: Phaser.GameObjects.Container;
  miss: () => void;
  /** The puzzle is done: the key is paid a moment later. */
  win: () => void;
}
/** A puzzle keeps how far it has got: `draw` is called every time its panel is opened, so closing loses nothing. */
export type Puzzle = (ctx: Ctx) => void;
export interface PuzzleDef { icon: string; height: number; make: (rand: () => number) => Puzzle }

export type Add = <T extends Phaser.GameObjects.GameObject>(o: T) => T;

export function title(ctx: Ctx, key: Key, y: number, params?: Record<string, string | number>): void {
  ctx.panel.add(text(ctx.scene, 0, y, t(key, params), 52).setAlign('center'));
}

/** A layer of the panel that is thrown away and drawn again after every move. */
export function layer({ scene, panel }: Ctx, draw: (add: Add) => void): () => void {
  const c = scene.add.container(0, 0);
  panel.add(c);
  const redraw = (): void => {
    if (!c.active) return;
    c.removeAll(true);
    draw((o) => { c.add(o); return o; });
  };
  redraw();
  return redraw;
}

/** A round or square thing to tap, with what is written on it. */
export function pad(
  ctx: Ctx, add: Add, x: number, y: number, size: number, label: string, onTap: () => void,
  opts: { fill?: number; round?: boolean; font?: number } = {},
): void {
  const { fill = 0xffffff, round = false, font = size * 0.55 } = opts;
  const shape = round ? ctx.scene.add.circle(x, y, size / 2, fill) : ctx.scene.add.rectangle(x, y, size, size, fill);
  add(shape.setStrokeStyle(8, INK)).setInteractive().on('pointerdown', onTap);
  if (label) add(text(ctx.scene, x, y, label, font));
}

export const dots = (ctx: Ctx, add: Add, y: number, done: number, of: number): void => {
  add(text(ctx.scene, 0, y, Array.from({ length: of }, (_, i) => (i < done ? '🟢' : '⚪')).join(' '), 50));
};

/** One round of several done (the last one wins). */
export function roundDone(ctx: Ctx, done: number, of: number): void {
  if (done >= of) ctx.win(); else sfx.coin();
}
