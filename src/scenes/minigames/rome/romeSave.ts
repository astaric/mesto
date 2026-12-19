import { readJson, writeJson, SAVE_KEYS } from '../../../core/storage';
import { ARMY_SIZES, CIVILIANS, START_SOLDIERS } from './romeLogic';

/** The campaign: how many soldiers, which armies are beaten and which people have joined (both by index). */
export interface RomeSave { soldiers: number; beaten: number[]; joined: number[] }

const indexes = (v: unknown, n: number): number[] =>
  Array.isArray(v) ? [...new Set((v as unknown[]).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < n))] : [];

export function parseRome(raw: unknown): RomeSave {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RomeSave>;
  const soldiers = Number.isFinite(r.soldiers) ? Math.max(START_SOLDIERS, Math.floor(r.soldiers!)) : START_SOLDIERS;
  return { soldiers, beaten: indexes(r.beaten, ARMY_SIZES.length), joined: indexes(r.joined, CIVILIANS) };
}

export const romeSave: RomeSave = parseRome(readJson(SAVE_KEYS.rome));
export function saveRome(): void { writeJson(SAVE_KEYS.rome, romeSave); }
/** A new war: after all the armies are beaten. */
export function restartRome(): void {
  Object.assign(romeSave, parseRome(null));
  saveRome();
}
