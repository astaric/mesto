import { readJson, removeItem, writeJson, SAVE_KEY } from './storage';
import type { SaveSections } from './names';

// The one save: everything the game remembers, under a single versioned key, one section per owner. The module that
// owns a section (`profile.ts`, a game's `*Save.ts`) checks the shape of what it reads; this file only stores it.

export const SAVE_VERSION = 1;

/** Before there was one save, each section had a localStorage key of its own. */
export const OLD_KEYS = {
  profile: 'profile',
  forest: 'forest-save',
  hunt: 'hunt-save',
  mill: 'mill-save',
  idle: 'idle-save',
  footballLeague: 'football-save',
  baseballLeague: 'baseball-save',
  pizzaMenu: 'pizza-menu',
  pizzaShelf: 'pizza-tins',
  rome: 'rome-save',
  jail: 'jail-save',
} as const;
/** The forest record was stored on its own even before that. */
export const OLD_BEST_KEY = 'forest-best';

/** The sections with an old key, and those a game (or `stages.ts`, for `stars`) added since (`names.ts`). */
export type Section = keyof typeof OLD_KEYS | keyof SaveSections;
type Save = { version: number } & Partial<Record<Section, unknown>>;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** What an old device has under the old keys, as a save. */
function takeOver(): Save {
  const save: Save = { version: SAVE_VERSION };
  for (const [section, key] of Object.entries(OLD_KEYS) as [keyof typeof OLD_KEYS, string][]) {
    const value = readJson(key);
    if (value !== null) save[section] = value;
  }
  const best = Number(readJson(OLD_BEST_KEY)) || 0;
  if (best > 0) {
    const forest = isObject(save.forest) ? save.forest : {};
    save.forest = { ...forest, best: Math.max(Number(forest.best) || 0, best) };
  }
  // Before the shared wallet the forest kept its own coins.
  if (!isObject(save.profile) && isObject(save.forest) && 'coins' in save.forest) save.profile = { coins: save.forest.coins };
  return save;
}

/** The stored save; on a device that has none yet, the old keys are taken over and written as one. The old keys are
 *  left as they were (a backup: nothing writes them any more), so a failed or faulty takeover loses nothing. */
function current(): Save {
  const saved = readJson(SAVE_KEY);
  if (isObject(saved) && typeof saved.version === 'number') return saved as Save;
  const save = takeOver();
  if (Object.keys(save).length > 1) writeJson(SAVE_KEY, save);
  return save;
}

/** The stored section, or null when there is none. The caller validates the shape. */
export function readSave(section: Section): unknown { return current()[section] ?? null; }

/** Replace one section; the others (and any this version does not know) stay as they are. */
export function writeSave(section: Section, value: unknown): void { writeJson(SAVE_KEY, { ...current(), [section]: value }); }

/** Erase the save and the old keys, which would otherwise be taken over again. */
export function eraseSave(): void {
  for (const key of [SAVE_KEY, ...Object.values(OLD_KEYS), OLD_BEST_KEY]) removeItem(key);
}
