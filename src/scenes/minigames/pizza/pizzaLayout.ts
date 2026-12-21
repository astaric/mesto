/** Where things are on the pizzeria's prep line (design coordinates), and what a finger is over. */
import { inside, type Box } from '../../../core/box';
import { H, W } from '../../../core/layout';
import { INGREDIENTS, isAfterBake, type Ingredient } from './pizzaData';

export type { Box };
export interface Tin extends Box { k: Ingredient }

/** The pizza on the marble board. */
export const BOARD = { x: 1024, y: 1275 };
/** The guest's window, top left, and the oven, top right. */
export const HATCH: Box = { x: 280, y: 385, w: 480, h: 410 };
export const OVEN: Box = { x: 1770, y: 345, w: 460, h: 510 };
/** The part of the counter for the things that go on after baking: three tins by three. */
export const SHELF: Box = { x: 1719, y: 1240, w: 600, h: 430 };
export const BIN = { x: 1919, y: 1385, r: 75 }; // the ninth place of the after-baking block
/** A tap here empties the board into the bin. */
const BIN_TAP: Box = { x: BIN.x, y: BIN.y, w: 200, h: 200 };
/** Where letting go of the pizza throws it away: more generous than the bin's drawing. */
const BIN_DROP: Box = { x: BIN.x, y: BIN.y, w: 320, h: 320 };
/** The order ticket, hanging between the window and the oven. */
export const TICKET: Box = { x: 990, y: 310, w: 400, h: 510 };

/** The title bar of the menu that covers the screen, and its ◀ button, where the game's back button is. */
export const MENU_BAR: Box = { x: W / 2, y: 80, w: W, h: 160 };
export const MENU_BACK = { x: 100, y: MENU_BAR.y };
/** The cell of the `i`-th pizza in the menu, five to a row, with the list scrolled up by `scroll`. */
export const menuCell = (i: number, scroll = 0): Box =>
  ({ x: 244 + (i % 5) * 390, y: 363 + Math.floor(i / 5) * 386 - scroll, w: 370, h: 366 });
/** How far the list of `count` pizzas scrolls before its last row is in full view. */
export const maxMenuScroll = (count: number): number => Math.max(0, menuCell(count - 1).y + menuCell(0).h / 2 + 20 - H);

/** How far from the middle of the board a dropped ingredient still lands on the pizza. */
const DROP_RADIUS = 330;
/** How far from its middle the pizza can be picked up. */
const GRAB_RADIUS = 260;

/** The oven things that do not stand above the board but on the left, over the bin: fish in one row, herbs and egg below, then the hot ones. */
const LEFT: ReadonlySet<Ingredient> = new Set<Ingredient>(['tuna', 'prawns', 'anchovies', 'mussels', 'basil', 'rosemary', 'egg', 'feferoni', 'chilli']);
const oven = INGREDIENTS.filter((k) => !isAfterBake(k) && !LEFT.has(k));
const left = INGREDIENTS.filter((k) => LEFT.has(k));
const late = INGREDIENTS.filter(isAfterBake);

/** One tin for every ingredient, always in the same place (`x`, `y` is the middle): oven things in two rows above
 *  the board and a block left of it, the others right of it. */
export const TINS: Tin[] = [
  ...oven.map((k, i) => ({ k, x: 129 + (i % 10) * 200 + (i >= 10 ? 100 : 0), y: i < 10 ? 715 : 915, w: 190, h: 180 })),
  ...left.map((k, i) => ({ k, x: 129 + (i % 3) * 200, y: 1095 + Math.floor(i / 3) * 145, w: 190, h: 135 })),
  ...late.map((k, i) => ({ k, x: 1519 + (i % 3) * 200, y: 1095 + Math.floor(i / 3) * 145, w: 190, h: 135 })),
];

const near = (x: number, y: number, r: number): boolean => Math.hypot(x - BOARD.x, y - BOARD.y) <= r;

/** The index in `TINS` of the place under the finger. */
export const placeAt = (x: number, y: number): number => TINS.findIndex((tin) => inside(tin, x, y));
export const tinAt = (x: number, y: number): Tin | undefined => TINS.find((tin) => inside(tin, x, y));
export const onBoard = (x: number, y: number): boolean => near(x, y, DROP_RADIUS);
export const onPizza = (x: number, y: number): boolean => near(x, y, GRAB_RADIUS);
export const onTicket = (x: number, y: number): boolean => inside(TICKET, x, y);
export const onHatch = (x: number, y: number): boolean => inside(HATCH, x, y);
export const onBin = (x: number, y: number): boolean => inside(BIN_TAP, x, y);
/** Which of the first `count` menu cells is under the finger; the title bar hides what scrolled under it. */
export const menuAt = (x: number, y: number, count: number, scroll = 0): number | undefined =>
  y <= MENU_BAR.h ? undefined : Array.from({ length: count }, (_, i) => i).find((i) => inside(menuCell(i, scroll), x, y));

/** Where a dragged pizza was let go. */
export function pizzaTarget(x: number, y: number): 'oven' | 'guest' | 'bin' | null {
  if (inside(OVEN, x, y)) return 'oven';
  if (inside(BIN_DROP, x, y)) return 'bin';
  return inside(HATCH, x, y) ? 'guest' : null;
}
