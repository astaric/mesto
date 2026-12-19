// The puzzles played on a board: a torn picture, a mirror drawing, a maze, water pipes and a pair of scales.
import { sfx } from '../../../../../core/sfx';
import { INK } from '../../../../../core/theme';
import { text } from '../../../../../core/touch';
import {
  MAZE_SIDE, MIRROR_H, MIRROR_W, PICTURE_SIDE, PIPE_SIDE, WEIGHTS, ends, flow, isMirror, load, newDrawings, newMaze, newPicture,
  newPipes, newTargets, pictureDone, rotate, swap, walk,
} from '../puzzleLogic';
import { dots, layer, pad, roundDone, title, type PuzzleDef } from './panel';

const PICTURE_ART = 'west-gold';

export const picture: PuzzleDef = {
  icon: '🧩', height: 1380,
  make: (rand) => {
    let pieces = newPicture(rand);
    return (ctx) => {
      const { scene } = ctx;
      const texture = scene.textures.get(PICTURE_ART);
      const { width, height } = texture.getSourceImage();
      const [w, h] = [width / PICTURE_SIDE, height / PICTURE_SIDE];
      for (let i = 0; i < PICTURE_SIDE ** 2; i++) {
        if (!texture.has(`piece${i}`)) texture.add(`piece${i}`, 0, (i % PICTURE_SIDE) * w, Math.floor(i / PICTURE_SIDE) * h, w, h);
      }
      const [cw, ch] = [300, (300 * h) / w];
      title(ctx, 'jail.picture', -610);
      ctx.panel.add(scene.add.image(0, -450, PICTURE_ART, '__BASE').setScale(280 / width));
      let chosen = -1;
      const redraw = layer(ctx, (add) => {
        pieces.forEach((piece, place) => {
          const x = ((place % PICTURE_SIDE) - 1) * cw;
          const y = -260 + ch / 2 + Math.floor(place / PICTURE_SIDE) * ch;
          const img = add(scene.add.image(x, y, PICTURE_ART, `piece${piece}`).setDisplaySize(cw - 8, ch - 8)).setInteractive();
          if (place === chosen) add(scene.add.rectangle(x, y, cw - 8, ch - 8).setStrokeStyle(16, 0xffd23f));
          img.on('pointerdown', () => {
            if (pictureDone(pieces)) return;
            sfx.click();
            if (chosen < 0) chosen = place;
            else { pieces = swap(pieces, chosen, place); chosen = -1; }
            redraw();
            if (pictureDone(pieces)) ctx.win();
          });
        });
      });
    };
  },
};

export const mirror: PuzzleDef = {
  icon: '🪞', height: 1100,
  make: (rand) => {
    const drawings = newDrawings(rand);
    let round = 0;
    const filled = new Set<number>();
    return (ctx) => {
      title(ctx, 'jail.mirror', -460);
      const size = 150;
      const redraw = layer(ctx, (add) => {
        dots(ctx, add, -370, round, drawings.length);
        const left = drawings[Math.min(round, drawings.length - 1)];
        for (let i = 0; i < MIRROR_W * MIRROR_H; i++) {
          const x = -480 + size / 2 + (i % MIRROR_W) * size, y = -220 + Math.floor(i / MIRROR_W) * size;
          add(ctx.scene.add.rectangle(x, y, size - 8, size - 8, left.includes(i) ? 0x3fa7ff : 0xffffff).setStrokeStyle(6, INK));
          pad(ctx, add, x + 510, y, size - 8, '', () => {
            if (round >= drawings.length) return;
            sfx.click();
            if (!filled.delete(i)) filled.add(i);
            if (isMirror(left, filled)) { round++; if (round < drawings.length) filled.clear(); redraw(); roundDone(ctx, round, drawings.length); return; }
            redraw();
          }, { fill: filled.has(i) ? 0x3fa7ff : 0xffffff });
        }
        add(ctx.scene.add.rectangle(0, 5, 14, MIRROR_H * size + 40, INK));
      });
    };
  },
};

export const maze: PuzzleDef = {
  icon: '🌀', height: 1380,
  make: (rand) => {
    const ways = newMaze(rand);
    let here = 0;
    const goal = MAZE_SIDE ** 2 - 1;
    return (ctx) => {
      const { scene } = ctx;
      title(ctx, 'jail.maze', -610);
      const size = 120, left = -(MAZE_SIDE * size) / 2, top = -540;
      const centre = (i: number): [number, number] => [left + (i % MAZE_SIDE + 0.5) * size, top + (Math.floor(i / MAZE_SIDE) + 0.5) * size];
      const walls = scene.add.graphics().fillStyle(0xffffff).fillRect(left, top, MAZE_SIDE * size, MAZE_SIDE * size).lineStyle(10, INK);
      ways.forEach((open, i) => {
        const [x, y] = centre(i);
        const h = size / 2;
        const sides = [[-h, -h, h, -h], [h, -h, h, h], [-h, h, h, h], [-h, -h, -h, h]];
        sides.forEach(([ax, ay, bx, by], side) => { if (!open.includes(side)) walls.lineBetween(x + ax, y + ay, x + bx, y + by); });
      });
      ctx.panel.add(walls);
      const redraw = layer(ctx, (add) => {
        add(text(scene, ...centre(goal), '🗝️', 80));
        add(text(scene, ...centre(here), '🐭', 80));
      });
      const go = (side: number): void => {
        if (here === goal) return;
        const next = walk(ways, here, side);
        if (next === here) { sfx.boing(); return; }
        sfx.click();
        here = next;
        redraw();
        if (here === goal) ctx.win();
      };
      const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { ctx.panel.add(o); return o; };
      [['⬆️', 0, 390], ['➡️', 190, 570], ['⬇️', 0, 570], ['⬅️', -190, 570]].forEach(([arrow, x, y], side) =>
        pad(ctx, add, x as number, y as number, 170, arrow as string, () => go(side), { fill: 0xffd23f }));
    };
  },
};

const CELL = 210;

export const pipes: PuzzleDef = {
  icon: '🚰', height: 1200,
  make: (rand) => {
    let grid = newPipes(rand);
    return (ctx) => {
      const { scene } = ctx;
      const at = (n: number): number => (n - (PIPE_SIDE - 1) / 2) * CELL;
      const top = 80;
      title(ctx, 'jail.pipes', -510);
      ctx.panel.add([text(scene, at(0) - 160, at(0) + top, '💧', 100), text(scene, at(PIPE_SIDE - 1) + 160, at(PIPE_SIDE - 1) + top, '🗝️', 100)]);
      const redraw = layer(ctx, (add) => {
        const { wet } = flow(grid);
        grid.forEach((pipe, i) => {
          const [x, y] = [at(i % PIPE_SIDE), at(Math.floor(i / PIPE_SIDE)) + top];
          pad(ctx, add, x, y, CELL - 8, '', () => {
            if (flow(grid).out) return;
            sfx.click();
            grid = rotate(grid, i);
            redraw();
            if (flow(grid).out) ctx.win();
          });
          const g = add(scene.add.graphics());
          const colour = wet.includes(i) ? 0x3fa7ff : 0x8a8f9a;
          g.lineStyle(60, colour).fillStyle(colour).fillCircle(x, y, 30);
          for (const side of ends(pipe)) {
            const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side];
            g.lineBetween(x, y, x + (dx * (CELL - 8)) / 2, y + (dy * (CELL - 8)) / 2);
          }
        });
      });
    };
  },
};

export const scales: PuzzleDef = {
  icon: '⚖️', height: 1080,
  make: (rand) => {
    const targets = newTargets(rand);
    let weighed = 0, pause = false, on: boolean[] = WEIGHTS.map(() => false);
    return (ctx) => {
      const { scene } = ctx;
      pause = false;
      title(ctx, 'jail.scales', -450);
      const next = (): void => {
        pause = false;
        weighed++;
        if (weighed < targets.length) on = WEIGHTS.map(() => false);
        redraw();
        roundDone(ctx, weighed, targets.length);
      };
      const redraw = layer(ctx, (add) => {
        const target = targets[Math.min(weighed, targets.length - 1)];
        dots(ctx, add, -350, weighed, targets.length);
        // the heavier side hangs lower
        const lean = Math.sign(load(on) - target) * 70;
        const g = add(scene.add.graphics());
        g.fillStyle(INK).fillTriangle(0, -60, -90, 130, 90, 130);
        g.lineStyle(18, INK).lineBetween(-330, -60 - lean, 330, -60 + lean);
        for (const [x, y] of [[-330, -60 - lean], [330, -60 + lean]]) {
          g.lineStyle(6, INK).lineBetween(x, y, x - 150, y + 130).lineBetween(x, y, x + 150, y + 130);
          g.lineStyle(20, INK).lineBetween(x - 160, y + 130, x + 160, y + 130);
        }
        add(scene.add.rectangle(-330, 10 - lean, 170, 110, 0x8a8f9a).setStrokeStyle(8, INK));
        add(text(scene, -330, 10 - lean, String(target), 80));
        const onPan = WEIGHTS.filter((_, i) => on[i]);
        onPan.forEach((n, k) => add(text(scene, 330 + (k - (onPan.length - 1) / 2) * 75, 25 + lean, String(n), 70)));
        WEIGHTS.forEach((n, i) => pad(ctx, add, (i - (WEIGHTS.length - 1) / 2) * 200, 370, 170, String(n), () => {
          if (pause || weighed >= targets.length) return;
          sfx.click();
          on[i] = !on[i];
          redraw();
          if (load(on) !== targets[weighed]) return;
          pause = true;
          scene.time.delayedCall(800, next);
        }, { round: true, fill: on[i] ? 0xffffff : 0xffd23f }));
      });
    };
  },
};
