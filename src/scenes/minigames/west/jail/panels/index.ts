import { sfx } from '../../../../../core/sfx';
import type { PuzzleKind } from '../puzzleLogic';
import { maze, mirror, picture, pipes, scales } from './boards';
import { hanoi, jugs, memory, river, simon, word } from './games';
import type { Ctx, PuzzleDef } from './panel';
import { clock, count, odd, order, pattern, sums } from './questions';

const DEFS: Record<PuzzleKind, PuzzleDef> = {
  odd, pattern, count, order, memory, picture, clock, sums, maze, simon, mirror, pipes, word, scales, jugs, hanoi, river,
};

/** The puzzle of one room, from the moment the room is entered to the key it pays. */
export function makePuzzle(kind: PuzzleKind, rand: () => number): { icon: string; height: number; open: (ctx: Omit<Ctx, 'win'>, solved: () => void) => void } {
  const { icon, height, make } = DEFS[kind];
  const draw = make(rand);
  let won = false;
  return {
    icon, height,
    open: (ctx, solved) => {
      // a moment to see the finished puzzle; closed meanwhile, the key is paid on the next opening
      const later = (): void => { ctx.scene.time.delayedCall(700, () => { if (ctx.panel.active) solved(); }); };
      draw({ ...ctx, win: () => { won = true; sfx.ding(); later(); } });
      if (won) later();
    },
  };
}
