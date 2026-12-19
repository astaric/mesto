// The escape from the jail: what a tap on each thing in the cell does, and the puzzles on the way. No Phaser in here.

import type { PuzzleKind } from './puzzleLogic';

export type Thing = 'puzzle' | 'pillow' | 'brick' | 'chest' | 'vent' | 'cupboard' | 'key' | 'door';
/** What can be in the bag. `rod` is the magnet tied to the string. */
export type Item = 'spoon' | 'note' | 'screwdriver' | 'string' | 'magnet' | 'rod' | 'key';

/** A room is numbered from 1. */
export type Level = number;

export interface Room {
  things: readonly Thing[];
  /** What is under the pillow, behind the loose brick and in the chest. */
  pillow?: 'spoon' | 'string';
  brick?: 'key' | 'note';
  chest?: 'magnet' | 'screwdriver';
  /** A puzzle on the wall that pays with the key. */
  puzzle?: PuzzleKind;
}
/** A room with one task on the wall: solve it and the key to the door is yours. */
const task = (puzzle: PuzzleKind): Room => ({ things: ['puzzle', 'door'], puzzle });

/** The rooms to get out of, one after the other: each harder than the one before. */
export const ROOMS: readonly Room[] = [
  // a spoon, a loose brick with the key behind it, the door
  { things: ['pillow', 'brick', 'door'], pillow: 'spoon', brick: 'key' },
  task('odd'),
  task('pattern'),
  task('count'),
  task('order'),
  // count two kinds of things for the chest, then fish the guard's key
  { things: ['pillow', 'chest', 'key', 'door'], pillow: 'string', chest: 'magnet' },
  task('memory'),
  task('picture'),
  task('clock'),
  task('sums'),
  task('maze'),
  task('simon'),
  task('mirror'),
  task('pipes'),
  task('word'),
  task('scales'),
  task('jugs'),
  task('hanoi'),
  task('river'),
  // everything at once
  { things: ['pillow', 'brick', 'chest', 'vent', 'cupboard', 'key', 'door'], pillow: 'spoon', brick: 'note', chest: 'screwdriver' },
];
export const ROOM_COUNT = ROOMS.length;
export const roomOf = (level: Level): Room => ROOMS[level - 1];

export interface Escape {
  level: Level;
  /** The things in the bag now: what was found and not used up. */
  bag: Item[];
  /** What has been dealt with: it gives nothing more. `vent` is unscrewed, `lamps` behind it are all lit. */
  done: Partial<Record<Thing | 'lamps', boolean>>;
}
export const newEscape = (level: Level): Escape => ({ level, bag: [], done: {} });

export const held = (e: Escape): Item[] => [...e.bag];
const drop = (e: Escape, ...items: Item[]): void => { e.bag = e.bag.filter((i) => !items.includes(i)); };

/** The item a thing has to be used with (the vent only until its screws are out). */
export const NEEDS: Partial<Record<Thing, Item>> = { brick: 'spoon', vent: 'screwdriver', key: 'rod', door: 'key' };

/** An item name: it was found. `code`, `lamps`, `colors`: that puzzle opens. `no`: nothing happens. */
export type Result = 'spoon' | 'string' | 'note' | 'key' | 'code' | 'lamps' | 'colors' | 'puzzle' | 'out' | 'no';

/** Tap `thing`, or use `item` from the bag on it; the state changes when something is gained without a puzzle. */
export function use(e: Escape, thing: Thing, item: Item | null = null): Result {
  const room = roomOf(e.level);
  if (!room.things.includes(thing)) return 'no';
  const has = item !== null && item === NEEDS[thing] && e.bag.includes(item);
  if (thing === 'puzzle' && !e.done.puzzle) return 'puzzle';
  if (thing === 'pillow' && room.pillow && !e.done.pillow) { e.done.pillow = true; e.bag.push(room.pillow); return room.pillow; }
  if (thing === 'brick' && has && room.brick) { drop(e, 'spoon'); e.done.brick = true; e.bag.push(room.brick); return room.brick; }
  if (thing === 'chest' && !e.done.chest) return 'code';
  if (thing === 'vent' && !e.done.lamps && (e.done.vent || has)) { drop(e, 'screwdriver'); e.done.vent = true; return 'lamps'; }
  if (thing === 'cupboard' && !e.done.cupboard) return 'colors';
  if (thing === 'key' && has) { drop(e, 'rod'); e.done.key = true; e.bag.push('key'); return 'key'; }
  if (thing === 'door' && has) { drop(e, 'key'); e.done.door = true; return 'out'; }
  return 'no';
}

/** The puzzle on the wall is solved: the key is yours. */
export function solvePuzzle(e: Escape): boolean {
  if (!roomOf(e.level).puzzle || e.done.puzzle) return false;
  e.done.puzzle = true;
  e.bag.push('key');
  return true;
}

/** Put two things from the bag together: the magnet on the string makes a rod to fish with. */
export function combine(e: Escape, a: Item, b: Item): boolean {
  if (!e.bag.includes(a) || !e.bag.includes(b) || [a, b].sort().join() !== 'magnet,string') return false;
  drop(e, 'magnet', 'string');
  e.bag.push('rod');
  return true;
}

const shuffle = (n: number, rand: () => number): number[] => {
  const pool = Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: n }, () => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
};
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

// ---------- the chest: count what the note says ----------

/** Creatures and things in the cell. The chest's wheels stand for some of them; the rest are there to confuse. */
export const COUNTED = ['🐭', '🕯️', '🕷️', '🦇'] as const;
/** `counts` has one entry per kind in the cell, `order` the kind each wheel of the chest stands for. */
export interface Count { counts: number[]; order: number[] }
/** The first chest is small: two wheels, three kinds, up to 4 of each. The last has three wheels, four kinds, up to 6. */
export function newCount(rand: () => number, level: Level = ROOM_COUNT): Count {
  const [kinds, wheels, most] = level === ROOM_COUNT ? [4, 3, 6] : [3, 2, 4];
  return { counts: Array.from({ length: kinds }, () => 2 + Math.floor(rand() * (most - 1))), order: shuffle(kinds, rand).slice(0, wheels) };
}
export const chestCode = (c: Count): number[] => c.order.map((k) => c.counts[k]);

export function openChest(e: Escape, c: Count, entered: readonly number[]): boolean {
  const gift = roomOf(e.level).chest;
  if (!gift || e.done.chest || !same(chestCode(c), entered)) return false;
  drop(e, 'note');
  e.done.chest = true;
  e.bag.push(gift);
  return true;
}

// ---------- behind the vent: all the lamps on ----------

export const LAMPS = 5;
/** Each switch turns its own lamp and the two beside it. */
export const toggle = (lamps: readonly boolean[], i: number): boolean[] => lamps.map((on, k) => (Math.abs(k - i) <= 1 ? !on : on));

/** All on, then some switches flipped: so it can always be solved, and never starts solved. */
export function newLamps(rand: () => number): boolean[] {
  const flips = shuffle(LAMPS, rand).slice(0, 3);
  return flips.reduce(toggle, Array<boolean>(LAMPS).fill(true));
}

export function lightsOn(e: Escape, lamps: readonly boolean[]): boolean {
  if (e.done.lamps || !lamps.every(Boolean)) return false;
  e.done.lamps = true;
  e.bag.push('string');
  return true;
}

// ---------- the cupboard: colours in the order of the chalk marks ----------

export const CHALK = 4;
/** `order[k]` is the colour of the mark with k + 1 strokes, chalked somewhere in the cell. */
export const newColors = (rand: () => number): number[] => shuffle(CHALK, rand);

export function openCupboard(e: Escape, order: readonly number[], entered: readonly number[]): boolean {
  if (e.done.cupboard || !same(order, entered)) return false;
  e.done.cupboard = true;
  e.bag.push('magnet');
  return true;
}
