// Where the things that take taps are inside the sawmill's buildings (design coordinates): the scene draws them there,
// and millSim.ts finds what was tapped.
import type { Box } from '../../../core/box';
import { W } from '../../../core/layout';

const gridX = (i: number): number => W / 2 + ((i % 5) - 2) * 390;

/** The saw bench with everything on it. */
export const SAW_ZONE: Box = { x: W / 2, y: 800, w: 1500, h: 800 };
/** The workbench while a product is being hammered: it covers the cards. */
export const HAMMER_ZONE: Box = { x: W / 2, y: 800, w: W, h: 1000 };
/** The card of the `i`-th product in the workshop, and in the market. */
export const workCard = (i: number): Box => ({ x: gridX(i), y: 590 + Math.floor(i / 5) * 400, w: 350, h: 360 });
export const sellCard = (i: number): Box => ({ x: gridX(i), y: 560 + Math.floor(i / 5) * 360, w: 350, h: 330 });
export const SELL_ALL: Box = { x: W / 2, y: 1225, w: 620, h: 100 };
/** The `i`-th line of equipment and the `i`-th worker in the shop. */
export const gearRow = (i: number): Box => ({ x: 520, y: 600 + i * 240, w: 940, h: 215 });
export const workerRow = (i: number): Box => ({ x: 1530, y: 570 + i * 190, w: 940, h: 170 });
