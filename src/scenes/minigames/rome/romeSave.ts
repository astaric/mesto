import { readJson, writeJson, SAVE_KEYS } from '../../../core/storage';
import { ARMY_COUNT, ARMY_MAX, ARMY_START, START_SOLDIERS } from './romeLogic';

/** The campaign: how many soldiers you have, which armies are beaten (by index) and how big each army has grown. */
export interface RomeSave { soldiers: number; beaten: number[]; sizes: number[] }

const indexes = (v: unknown, n: number): number[] =>
  Array.isArray(v) ? [...new Set((v as unknown[]).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < n))] : [];
const atLeast = (v: unknown, min: number, max = Infinity): number =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v as number))) : min;

export function parseRome(raw: unknown): RomeSave {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RomeSave>;
  const sizes = Array.isArray(r.sizes) ? r.sizes : [];
  return {
    soldiers: atLeast(r.soldiers, START_SOLDIERS),
    beaten: indexes(r.beaten, ARMY_COUNT),
    sizes: Array.from({ length: ARMY_COUNT }, (_, i) => atLeast(sizes[i], ARMY_START, ARMY_MAX)),
  };
}

export const romeSave: RomeSave = parseRome(readJson(SAVE_KEYS.rome));
export function saveRome(): void { writeJson(SAVE_KEYS.rome, romeSave); }
/** A new war: after all the armies are beaten. */
export function restartRome(): void {
  Object.assign(romeSave, parseRome(null));
  saveRome();
}
