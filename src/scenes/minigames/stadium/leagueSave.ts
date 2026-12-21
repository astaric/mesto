import { readSave, writeSave, type Section } from '../../../core/save';

// What a league remembers (football and baseball each have their own): the players bought and how far up the child
// has won. Coins are in the shared wallet (see `profile.ts`).

export interface LeagueSave { owned: string[]; beaten: number }

export function loadLeague(section: Section): LeagueSave {
  const raw = readSave(section) as Partial<LeagueSave> | null;
  const owned = Array.isArray(raw?.owned) ? [...new Set(raw.owned.filter((id): id is string => typeof id === 'string'))] : [];
  const beaten = Number(raw?.beaten);
  return { owned, beaten: Number.isFinite(beaten) ? Math.max(0, Math.floor(beaten)) : 0 };
}

export const saveLeague = (section: Section, save: LeagueSave): void => writeSave(section, save);
