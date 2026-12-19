import Phaser from 'phaser';
import { sfx } from '../../../../core/sfx';
import { INK } from '../../../../core/theme';
import { text } from '../../../../core/touch';
import { t } from '../../../../i18n';
import {
  PICTURE_SIDE, PIPE_SIDE, SYMBOLS, WEIGHTS, ends, flow, load, newPatterns, newPicture, newPipes, newTargets, pictureDone, rotate, swap,
  type Pattern, type Pipe, type PuzzleKind,
} from './puzzleLogic';

/** How far each puzzle has got: closing the panel loses nothing. */
export interface Puzzles { patterns: Pattern[]; round: number; picture: number[]; pipes: Pipe[]; targets: number[]; weighed: number; on: boolean[] }
export const newPuzzles = (rand: () => number): Puzzles => ({
  patterns: newPatterns(rand), round: 0, picture: newPicture(rand), pipes: newPipes(rand), targets: newTargets(rand), weighed: 0,
  on: WEIGHTS.map(() => false),
});

interface Ctx {
  scene: Phaser.Scene;
  /** The open panel; what is drawn goes in here, around its middle. */
  panel: Phaser.GameObjects.Container;
  state: Puzzles;
  miss: () => void;
  solved: () => void;
}

export const PUZZLE_HEIGHT: Record<PuzzleKind, number> = { pattern: 800, picture: 1380, pipes: 1200, scales: 1080 };
export const PUZZLE_ICON: Record<PuzzleKind, string> = { pattern: '🔮', picture: '🧩', pipes: '🚰', scales: '⚖️' };

/** A layer of the panel that is thrown away and drawn again after every move. */
function layer({ scene, panel }: Ctx, draw: (add: <T extends Phaser.GameObjects.GameObject>(o: T) => T) => void): () => void {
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

/** Call `solved` a moment later, so the finished puzzle is seen (not if the panel was closed meanwhile). */
const finish = ({ scene, panel, solved }: Ctx): void => {
  sfx.ding();
  scene.time.delayedCall(700, () => { if (panel.active) solved(); });
};

function pattern(ctx: Ctx): void {
  const { scene, state } = ctx;
  ctx.panel.add(text(scene, 0, -310, t('jail.pattern'), 52));
  const redraw = layer(ctx, (add) => {
    const { shown } = state.patterns[Math.min(state.round, state.patterns.length - 1)];
    add(text(scene, 0, -200, state.patterns.map((_, i) => (i < state.round ? '🟢' : '⚪')).join(' '), 50));
    const step = Math.min(130, 960 / (shown.length + 1));
    [...shown.map((s) => SYMBOLS[s] as string), '❓'].forEach((emoji, i) => add(text(scene, (i - shown.length / 2) * step, -40, emoji, 90)));
  });
  SYMBOLS.forEach((emoji, s) => {
    const x = (s - (SYMBOLS.length - 1) / 2) * 230;
    const pad = scene.add.circle(x, 200, 100, 0xffffff).setStrokeStyle(10, INK).setInteractive();
    pad.on('pointerdown', () => {
      if (state.round >= state.patterns.length) return;
      if (s !== state.patterns[state.round].answer) { ctx.miss(); return; }
      state.round++;
      redraw();
      if (state.round >= state.patterns.length) finish(ctx);
      else sfx.coin();
    });
    ctx.panel.add([pad, text(scene, x, 200, emoji, 110)]);
  });
}

const PICTURE_ART = 'west-gold';

function picture(ctx: Ctx): void {
  const { scene, state } = ctx;
  const texture = scene.textures.get(PICTURE_ART);
  const { width, height } = texture.getSourceImage();
  const [w, h] = [width / PICTURE_SIDE, height / PICTURE_SIDE];
  for (let i = 0; i < PICTURE_SIDE ** 2; i++) {
    if (!texture.has(`piece${i}`)) texture.add(`piece${i}`, 0, (i % PICTURE_SIDE) * w, Math.floor(i / PICTURE_SIDE) * h, w, h);
  }
  const [cw, ch] = [300, (300 * h) / w];
  ctx.panel.add([text(scene, 0, -610, t('jail.picture'), 52), scene.add.image(0, -450, PICTURE_ART, '__BASE').setScale(280 / width)]);
  let chosen = -1;
  const redraw = layer(ctx, (add) => {
    state.picture.forEach((piece, place) => {
      const x = ((place % PICTURE_SIDE) - 1) * cw;
      const y = -320 + ch / 2 + Math.floor(place / PICTURE_SIDE) * ch + 60;
      const img = add(scene.add.image(x, y, PICTURE_ART, `piece${piece}`).setDisplaySize(cw - 8, ch - 8)).setInteractive();
      if (place === chosen) add(scene.add.rectangle(x, y, cw - 8, ch - 8).setStrokeStyle(16, 0xffd23f));
      img.on('pointerdown', () => {
        if (pictureDone(state.picture)) return;
        sfx.click();
        if (chosen < 0) chosen = place;
        else { state.picture = swap(state.picture, chosen, place); chosen = -1; }
        redraw();
        if (pictureDone(state.picture)) finish(ctx);
      });
    });
  });
}

const CELL = 210;

function pipes(ctx: Ctx): void {
  const { scene, state } = ctx;
  const at = (n: number): number => (n - (PIPE_SIDE - 1) / 2) * CELL;
  const top = 80;
  ctx.panel.add([
    text(scene, 0, -510, t('jail.pipes'), 52),
    text(scene, at(0) - 160, at(0) + top, '💧', 100),
    text(scene, at(PIPE_SIDE - 1) + 160, at(PIPE_SIDE - 1) + top, '🗝️', 100),
  ]);
  const redraw = layer(ctx, (add) => {
    const { wet } = flow(state.pipes);
    state.pipes.forEach((pipe, i) => {
      const [x, y] = [at(i % PIPE_SIDE), at(Math.floor(i / PIPE_SIDE)) + top];
      const box = add(scene.add.rectangle(x, y, CELL - 8, CELL - 8, 0xffffff).setStrokeStyle(6, INK)).setInteractive();
      const g = add(scene.add.graphics());
      const colour = wet.includes(i) ? 0x3fa7ff : 0x8a8f9a;
      g.lineStyle(60, colour).fillStyle(colour).fillCircle(x, y, 30);
      for (const side of ends(pipe)) {
        const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side];
        g.lineBetween(x, y, x + (dx * (CELL - 8)) / 2, y + (dy * (CELL - 8)) / 2);
      }
      box.on('pointerdown', () => {
        if (flow(state.pipes).out) return;
        sfx.click();
        state.pipes = rotate(state.pipes, i);
        redraw();
        if (flow(state.pipes).out) finish(ctx);
      });
    });
  });
}

function scales(ctx: Ctx): void {
  const { scene, state } = ctx;
  ctx.panel.add(text(scene, 0, -450, t('jail.scales'), 52));
  let pause = false;
  const knobs: Phaser.GameObjects.Arc[] = [];
  const redraw = layer(ctx, (add) => {
    const target = state.targets[Math.min(state.weighed, state.targets.length - 1)];
    const sum = load(state.on);
    add(text(scene, 0, -350, state.targets.map((_, i) => (i < state.weighed ? '🟢' : '⚪')).join(' '), 50));
    // the heavier side hangs lower
    const lean = Math.sign(sum - target) * 70;
    const g = add(scene.add.graphics());
    g.fillStyle(INK).fillTriangle(0, -60, -90, 130, 90, 130);
    g.lineStyle(18, INK).lineBetween(-330, -60 - lean, 330, -60 + lean);
    for (const [x, y] of [[-330, -60 - lean], [330, -60 + lean]]) {
      g.lineStyle(6, INK).lineBetween(x, y, x - 150, y + 130).lineBetween(x, y, x + 150, y + 130);
      g.lineStyle(20, INK).lineBetween(x - 160, y + 130, x + 160, y + 130);
    }
    add(scene.add.rectangle(-330, 10 - lean, 170, 110, 0x8a8f9a).setStrokeStyle(8, INK));
    add(text(scene, -330, 10 - lean, String(target), 80));
    const on = WEIGHTS.filter((_, i) => state.on[i]);
    on.forEach((n, k) => add(text(scene, 330 + (k - (on.length - 1) / 2) * 75, 25 + lean, String(n), 70)));
  });
  WEIGHTS.forEach((n, i) => {
    const x = (i - (WEIGHTS.length - 1) / 2) * 200;
    const knob = scene.add.circle(x, 370, 85, 0xffd23f).setStrokeStyle(10, INK).setInteractive();
    knob.on('pointerdown', () => {
      if (pause || state.weighed >= state.targets.length) return;
      sfx.click();
      state.on[i] = !state.on[i];
      knob.setFillStyle(state.on[i] ? 0xffffff : 0xffd23f);
      redraw();
      if (load(state.on) !== state.targets[state.weighed]) return;
      pause = true;
      scene.time.delayedCall(800, () => {
        pause = false;
        state.weighed++;
        if (state.weighed >= state.targets.length) { redraw(); finish(ctx); return; }
        sfx.coin();
        state.on = WEIGHTS.map(() => false);
        knobs.forEach((k) => { if (k.active) k.setFillStyle(0xffd23f); });
        redraw();
      });
    });
    if (state.on[i]) knob.setFillStyle(0xffffff);
    knobs.push(knob);
    ctx.panel.add([knob, text(scene, x, 370, String(n), 90)]);
  });
}

export function drawPuzzle(kind: PuzzleKind, ctx: Ctx): void {
  ({ pattern, picture, pipes, scales })[kind](ctx);
}
