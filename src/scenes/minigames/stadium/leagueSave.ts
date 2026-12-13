import { readJson, writeJson, type StorageKey } from '../../../core/storage';

// What a league remembers (football and baseball each have their own): the players bought and how far up the child
// has won. Coins are in the shared wallet (see `profile.ts`).

export interface LeagueSave { owned: string[]; beaten: number }

export function loadLeague(key: StorageKey): LeagueSave {
  const raw = readJson(key) as Partial<LeagueSave> | null;
  const owned = Array.isArray(raw?.owned) ? [...new Set(raw.owned.filter((id): id is string => typeof id === 'string'))] : [];
  const beaten = Number(raw?.beaten);
  return { owned, beaten: Number.isFinite(beaten) ? Math.max(0, Math.floor(beaten)) : 0 };
}

export const saveLeague = (key: StorageKey, save: LeagueSave): void => writeJson(key, save);
