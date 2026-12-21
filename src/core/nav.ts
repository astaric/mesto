/** Getting around: a screen opens a game, the game is won or left, and you are back where you came from. Opening pushes
 *  what to come back to onto a trail; finishing and ◀ take it off again. A screen that only leads on to another
 *  (a shop to its game, the plane to the island, a lobby rebuilt) leaves the trail alone: it is still the same visit.
 *  Scenes use it through `GameScene.openGame()` and `goBack()`. No Phaser here. */
import type { SceneKey } from './names';

/** A screen and the `data` it is opened with. */
export interface Place { scene: SceneKey; data?: object }

export interface Visit {
  /** Where ◀ and a finished game go. */
  back: Place;
  /** Where a won game goes instead: the next step of a stage map, or 'further' when the screen that opened it is done
   *  too and is left the same way. */
  won?: Place | 'further';
  /** What the stars won are saved under (`starKey()`). A game opened inside another one keeps the outer one's. */
  stars?: string;
}

/** With nowhere to go back to (`?scene=` on a scene no stage names), the town. */
const TOWN: Place = { scene: 'CityHub' };

let trail: Visit[] = [];

const forgets: (() => void)[] = [];

/** For what a game carries around the town until the next Play or pick from the minigame list: `forget` runs then. */
export function onNewOuting(forget: () => void): void { forgets.push(forget); }

/** Start from the title screen or the minigame list: nowhere to go back to, nothing carried. */
export function newOuting(): void {
  trail = [];
  forgets.forEach((forget) => forget());
}

export function visit(to: Visit): void { trail.push({ ...to, stars: to.stars ?? playing() }); }

/** Leave the game that is on: the place to show now. */
export function leave(won: boolean): Place {
  const top = trail.pop();
  if (!top) return TOWN;
  if (!won || !top.won) return top.back;
  return top.won === 'further' ? leave(false) : top.won;
}

/** The stars key of the game that is on. */
export function playing(): string | undefined { return trail.at(-1)?.stars; }
