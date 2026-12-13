import { readJson, writeJson } from './storage';

// What the football league remembers: the players bought and how far up the league the child has won.
// Coins are in the shared wallet (see `profile.ts`).

export const FOOTBALL_KEY = 'football-save';

export interface FootballSave { owned: string[]; beaten: number }

function load(): FootballSave {
  const raw = readJson(FOOTBALL_KEY) as Partial<FootballSave> | null;
  const owned = Array.isArray(raw?.owned) ? [...new Set(raw.owned.filter((id): id is string => typeof id === 'string'))] : [];
  const beaten = Number(raw?.beaten);
  return { owned, beaten: Number.isFinite(beaten) ? Math.max(0, Math.floor(beaten)) : 0 };
}

export const footballSave: FootballSave = load();

export function saveFootball(): void { writeJson(FOOTBALL_KEY, footballSave); }
