/** Which pictures each scene needs. A scene loads its own before `create()` (`GameScene.preload()`), and only those
 *  not loaded yet, so the game starts without waiting for all of `src/art`. Each game lists its scenes' pictures in its
 *  `game.ts`; `scenes/sceneArt.test.ts` checks the lists against the texture names in the code.
 *
 *  A list holds file names in `src/art` without `.svg`. `*` stands for one word of a name, `**` for any rest of it. */
import { groups } from './stages';
import type { GroupId } from './names';

/** A function: for a list that depends on what other games declare. */
export type ArtList = readonly string[] | (() => readonly string[]);

/** Loaded by `Boot`: what the title screen and the shared HUD draw. No scene has to list these. */
export const SHARED_ART: readonly string[] = ['city-icon', 'button', 'coin', 'star'];

/** A bought pet that walks along, in any coat (`profile.ts`). */
export const PET_ART: readonly string[] = ['dog-*', 'hound-*', 'cat', 'bunny'];

/** The signs and cards that show a group's stages. */
export const groupIcons = (id: GroupId): string[] => groups[id].stages.map((s) => s.icon);

const lists = new Map<string, ArtList>();

export function addArt(art: Record<string, ArtList>): void {
  for (const [scene, list] of Object.entries(art)) {
    if (lists.has(scene)) throw new Error(`two games have a scene ${scene}`);
    lists.set(scene, list);
  }
}

/** The patterns of scene `scene`. */
export function artOf(scene: string): readonly string[] {
  const list = lists.get(scene) ?? [];
  return typeof list === 'function' ? list() : list;
}

/** Every scene a game declared. */
export const artScenes = (): string[] => [...lists.keys()];

const toRegExp = (pattern: string): RegExp =>
  new RegExp(`^${pattern.split('**').map((part) => part.replaceAll('*', '[^-]+')).join('.*')}$`);

/** The names out of `all` that the patterns cover. */
export function matchArt(patterns: readonly string[], all: Iterable<string>): string[] {
  const res = patterns.map(toRegExp);
  return [...all].filter((name) => res.some((re) => re.test(name)));
}

// ---------- drawings loaded in pieces ----------

/** Drawings that are only ever shown piece by piece (the pizza toppings): how many pieces of each are needed, and how
 *  they are cut out of the drawing. Each piece is loaded as a texture `pieceKey(key, j)`. */
export interface Pieces {
  layers: ReadonlyMap<string, number>;
  split(key: string, svg: string, count: number): { key: string; svg: string }[];
}

const cuts: Pieces[] = [];

export function addPieces(pieces: Pieces): void { cuts.push(pieces); }

export const pieceKey = (layer: string, j: number): string => `${layer}-piece-${j}`;

/** How `key` is cut up, if it is. */
export function piecesOf(key: string): { count: number; split: Pieces['split'] } | undefined {
  for (const { layers, split } of cuts) {
    const count = layers.get(key);
    if (count) return { count, split };
  }
  return undefined;
}
