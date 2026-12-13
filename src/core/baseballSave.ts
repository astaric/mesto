import { loadLeague, saveLeague, type LeagueSave } from './leagueSave';

export const BASEBALL_KEY = 'baseball-save';
export const baseballSave: LeagueSave = loadLeague(BASEBALL_KEY);
export function saveBaseball(): void { saveLeague(BASEBALL_KEY, baseballSave); }
