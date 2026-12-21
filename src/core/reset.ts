import { eraseSave } from './save';

// What the reload button throws away: everything in the save (stars, coins, the pet and each game's progress).
// The language choice stays.

/** Erase everything the game saved (the page is reloaded right after, so the in-memory copies do not matter). */
export function resetProgress(): void { eraseSave(); }

/** `index.html`'s hold-to-reload button announces itself with this event just before it reloads the page. */
export const RESET_EVENT = 'reset-game';
