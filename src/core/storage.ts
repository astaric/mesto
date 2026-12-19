// localStorage can be missing or throw (private mode, blocked site data), so all access goes through here and
// the game always works without it.

/** Every key the game stores. Writing takes only these, so a new save cannot be left out of the reset. */
export const SAVE_KEYS = {
  profile: 'profile',
  forest: 'forest-save',
  forestBest: 'forest-best', // the forest record used to be stored on its own
  hunt: 'hunt-save',
  mill: 'mill-save',
  idle: 'idle-save',
  football: 'football-save',
  baseball: 'baseball-save',
  pizzaMenu: 'pizza-menu',
  pizzaShelf: 'pizza-shelf',
  rome: 'rome-save',
  jail: 'jail-save',
} as const;
/** The language choice: the one thing a reset keeps. */
export const LANG_KEY = 'lang';
export type StorageKey = (typeof SAVE_KEYS)[keyof typeof SAVE_KEYS] | typeof LANG_KEY;

export function readItem(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writeItem(key: StorageKey, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* storage is optional */ }
}

export function removeItem(key: string): void {
  try { localStorage.removeItem(key); } catch { /* storage is optional */ }
}

/** Parsed JSON stored under `key`, or null when absent or unreadable. The caller validates the shape. */
export function readJson(key: string): unknown {
  const raw = readItem(key);
  if (raw === null) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function writeJson(key: StorageKey, value: unknown): void { writeItem(key, JSON.stringify(value)); }
