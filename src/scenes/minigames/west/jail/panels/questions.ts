// The puzzles that ask a question a few times over, each time a bit harder.
import { sfx } from '../../../../../core/sfx';
import { INK } from '../../../../../core/theme';
import { text } from '../../../../../core/touch';
import {
  COUNT_KINDS, SYMBOLS, newClocks, newOdds, newOrders, newPatterns, newSums, newTallies,
} from '../puzzleLogic';
import { dots, layer, pad, roundDone, title, type Add, type Ctx, type PuzzleDef } from './panel';

/** `rounds` questions: `show` draws one and calls `answer` with whether the tap was right. */
function quiz<Q>(ctx: Ctx, at: { round: number }, rounds: Q[], dotsY: number, show: (q: Q, add: Add, answer: (right: boolean) => void) => void): void {
  const redraw = layer(ctx, (add) => {
    dots(ctx, add, dotsY, at.round, rounds.length);
    show(rounds[Math.min(at.round, rounds.length - 1)], add, (right) => {
      if (at.round >= rounds.length) return;
      if (!right) { ctx.miss(); return; }
      at.round++;
      redraw();
      roundDone(ctx, at.round, rounds.length);
    });
  });
}

/** A row of four answers. */
function choices(ctx: Ctx, add: Add, y: number, labels: string[], right: number, answer: (ok: boolean) => void, font = 90): void {
  labels.forEach((label, i) => pad(ctx, add, (i - (labels.length - 1) / 2) * 240, y, 200, label, () => answer(i === right), { round: true, font }));
}

export const odd: PuzzleDef = {
  icon: '🔍', height: 1000,
  make: (rand) => {
    const rounds = newOdds(rand), at = { round: 0 };
    return (ctx) => {
      title(ctx, 'jail.odd', -410);
      quiz(ctx, at, rounds, -320, (q, add, answer) => q.cells.forEach((cell, i) => {
        const x = (i % 4 - 1.5) * 220, y = -150 + Math.floor(i / 4) * 220;
        pad(ctx, add, x, y, 200, cell, () => answer(i === q.answer), { font: 120 });
      }));
    };
  },
};

export const pattern: PuzzleDef = {
  icon: '🔮', height: 800,
  make: (rand) => {
    const rounds = newPatterns(rand), at = { round: 0 };
    return (ctx) => {
      title(ctx, 'jail.pattern', -310);
      quiz(ctx, at, rounds, -200, (q, add, answer) => {
        const step = Math.min(130, 960 / (q.shown.length + 1));
        [...q.shown.map((s) => SYMBOLS[s] as string), '❓'].forEach((e, i) => add(text(ctx.scene, (i - q.shown.length / 2) * step, -40, e, 90)));
        choices(ctx, add, 200, [...SYMBOLS], q.answer, answer, 110);
      });
    };
  },
};

export const count: PuzzleDef = {
  icon: '🔢', height: 1150,
  make: (rand) => {
    const rounds = newTallies(rand), at = { round: 0 };
    return (ctx) => {
      title(ctx, 'jail.count', -490);
      quiz(ctx, at, rounds, -400, (q, add, answer) => {
        q.cells.forEach((kind, i) => add(text(ctx.scene, (i % 6 - 2.5) * 160, -290 + Math.floor(i / 6) * 130, COUNT_KINDS[kind], 90)));
        add(text(ctx.scene, 0, 240, `${COUNT_KINDS[q.ask]} = ❓`, 90));
        choices(ctx, add, 420, q.choices.map(String), q.answer, answer);
      });
    };
  },
};

export const sums: PuzzleDef = {
  icon: '➕', height: 800,
  make: (rand) => {
    const rounds = newSums(rand), at = { round: 0 };
    return (ctx) => {
      title(ctx, 'jail.sums', -310);
      quiz(ctx, at, rounds, -210, (q, add, answer) => {
        add(text(ctx.scene, 0, -30, q.text, 140));
        choices(ctx, add, 210, q.choices.map(String), q.answer, answer);
      });
    };
  },
};

export const clock: PuzzleDef = {
  icon: '🕰️', height: 1150,
  make: (rand) => {
    const rounds = newClocks(rand), at = { round: 0 };
    return (ctx) => {
      title(ctx, 'jail.clock', -490);
      quiz(ctx, at, rounds, -400, (q, add, answer) => {
        const y = -40, r = 290;
        add(ctx.scene.add.circle(0, y, r, 0xffffff).setStrokeStyle(16, INK));
        for (let n = 1; n <= 12; n++) {
          const a = (n / 12) * Math.PI * 2;
          add(text(ctx.scene, Math.sin(a) * 230, y - Math.cos(a) * 230, String(n), 56));
        }
        const hand = (turn: number, length: number, width: number): void => {
          const a = turn * Math.PI * 2;
          add(ctx.scene.add.graphics()).lineStyle(width, INK).lineBetween(0, y, Math.sin(a) * length, y - Math.cos(a) * length);
        };
        hand((q.hour % 12 + q.minute / 60) / 12, 120, 26);
        hand(q.minute / 60, 190, 14);
        choices(ctx, add, 420, q.times, q.answer, answer, 66);
      });
    };
  },
};

export const order: PuzzleDef = {
  icon: '🔟', height: 1000,
  make: (rand) => {
    const rounds = newOrders(rand);
    let round = 0, tapped: number[] = [];
    return (ctx) => {
      title(ctx, 'jail.order', -410);
      const redraw = layer(ctx, (add) => {
        dots(ctx, add, -320, round, rounds.length);
        const numbers = rounds[Math.min(round, rounds.length - 1)];
        const smallest = [...numbers].sort((a, b) => a - b);
        numbers.forEach((n, i) => {
          const x = (i % 3 - 1) * 280, y = -130 + Math.floor(i / 3) * 240;
          pad(ctx, add, x, y, 200, String(n), () => {
            if (round >= rounds.length || tapped.includes(n)) return;
            if (n !== smallest[tapped.length]) { ctx.miss(); return; }
            tapped.push(n);
            sfx.click();
            if (tapped.length === numbers.length) { round++; tapped = []; redraw(); roundDone(ctx, round, rounds.length); return; }
            redraw();
          }, { round: true, fill: tapped.includes(n) ? 0x9be08a : 0xffffff, font: 90 });
        });
      });
    };
  },
};
