/** Where things are on the pizzeria's prep line (design coordinates), and what a finger is over. */
import { INGREDIENTS, isAfterBake, type Ingredient } from './pizzaData';

export interface Box { x: number; y: number; w: number; h: number }
export interface Tin extends Box { k: Ingredient }

/** The pizza on the marble board. */
export const BOARD = { x: 1024, y: 1275 };
/** The guest's window, top left, and the oven, top right. */
export const HATCH: Box = { x: 280, y: 385, w: 480, h: 410 };
export const OVEN: Box = { x: 1770, y: 345, w: 460, h: 510 };
/** The wooden shelf of the things that go on after baking. */
export const SHELF: Box = { x: 1780, y: 1270, w: 480, h: 490 };
export const BIN = { x: 130, y: 1410, r: 80 };

/** How far from the middle of the board a dropped ingredient still lands on the pizza. */
const DROP_RADIUS = 330;
/** How far from its middle the pizza can be picked up. */
const GRAB_RADIUS = 260;

const oven = INGREDIENTS.filter((k) => !isAfterBake(k));
const late = INGREDIENTS.filter(isAfterBake);

/** One tin for every ingredient, always in the same place (`x`, `y` is the middle): oven things in two rows above
 *  the board, the others on the shelf. */
export const TINS: Tin[] = [
  ...oven.map((k, i) => ({ k, x: 129 + (i % 10) * 200 + (i >= 10 ? 100 : 0), y: i < 10 ? 715 : 915, w: 190, h: 180 })),
  ...late.map((k, i) => ({ k, x: 1670 + (i % 2) * 220 + (i === 4 ? 110 : 0), y: 1109 + Math.floor(i / 2) * 135, w: 190, h: 128 })),
];

const inside = (b: Box, x: number, y: number): boolean => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2;
const near = (x: number, y: number, r: number): boolean => Math.hypot(x - BOARD.x, y - BOARD.y) <= r;

export const tinAt = (x: number, y: number): Tin | undefined => TINS.find((tin) => inside(tin, x, y));
export const onBoard = (x: number, y: number): boolean => near(x, y, DROP_RADIUS);
export const onPizza = (x: number, y: number): boolean => near(x, y, GRAB_RADIUS);

/** Where a dragged pizza was let go. */
export function pizzaTarget(x: number, y: number): 'oven' | 'guest' | null {
  if (inside(OVEN, x, y)) return 'oven';
  return inside(HATCH, x, y) ? 'guest' : null;
}

/** A tin is open when this order was given it and it is its turn: before or after the oven. */
export const isTinOpen = (k: Ingredient, offered: readonly Ingredient[], baked: boolean): boolean =>
  offered.includes(k) && isAfterBake(k) === baked;
