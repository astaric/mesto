import { removeItem, SAVE_KEYS } from './storage';

// What the reload button throws away: coins, the pet, the weapons, the hunting rifles, the sawmill stock, the idle sawmill's upgrades, the football and baseball teams, the Roman war, the jail room you got to and the forest record. Stars are only kept while the
// page is open, so the reload itself clears them. The language choice stays.

/** Erase everything the game saved (the page is reloaded right after, so the in-memory copies do not matter). */
export function resetProgress(): void {
  for (const key of Object.values(SAVE_KEYS)) removeItem(key);
}

/** `index.html`'s hold-to-reload button announces itself with this event just before it reloads the page. */
export const RESET_EVENT = 'reset-game';
