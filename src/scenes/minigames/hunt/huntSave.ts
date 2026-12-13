import { HUNT_WEAPONS, type HuntWeaponId } from './huntWeapons';
import { readJson, writeJson, SAVE_KEYS } from '../../../core/storage';

// What the lookout hunt remembers between sessions: the rifles bought (with the shared wallet, see `profile.ts`)
// and the one in hand.

export interface HuntSave { owned: HuntWeaponId[]; weapon: HuntWeaponId }

const START: HuntWeaponId = 'rifle';

function load(): HuntSave {
  const raw = readJson(SAVE_KEYS.hunt) as Partial<HuntSave> | null;
  if (!raw || typeof raw !== 'object') return { owned: [START], weapon: START };
  const ids = HUNT_WEAPONS.map((w) => w.id);
  const owned = (Array.isArray(raw.owned) ? raw.owned : []).filter((id): id is HuntWeaponId => ids.includes(id));
  if (!owned.includes(START)) owned.unshift(START);
  const weapon = raw.weapon && owned.includes(raw.weapon) ? raw.weapon : START;
  return { owned, weapon };
}

export const huntSave: HuntSave = load();

export function saveHunt(): void { writeJson(SAVE_KEYS.hunt, huntSave); }
