import { WEAPONS, type WeaponId } from './weapons';
import { readSave, writeSave } from '../../../core/save';

// What the forest game remembers between sessions: the weapons bought (with the shared wallet, see
// `profile.ts`), the one in hand, the longest run and how many runs were started (the first ones teach the controls).

export interface ForestSave { owned: WeaponId[]; weapon: WeaponId; best: number; runs: number }

function load(): ForestSave {
  const raw = readSave('forest') as Partial<ForestSave> | null;
  if (!raw || typeof raw !== 'object') return { owned: ['pistol'], weapon: 'pistol', best: 0, runs: 0 };
  const ids = WEAPONS.map((w) => w.id);
  const owned = (Array.isArray(raw.owned) ? raw.owned : []).filter((id): id is WeaponId => ids.includes(id));
  if (!owned.includes('pistol')) owned.unshift('pistol');
  const weapon = raw.weapon && owned.includes(raw.weapon) ? raw.weapon : 'pistol';
  return { owned, weapon, best: Number(raw.best) || 0, runs: Math.max(0, Math.floor(Number(raw.runs) || 0)) };
}

export const forestSave: ForestSave = load();

export function saveForest(): void { writeSave('forest', forestSave); }
