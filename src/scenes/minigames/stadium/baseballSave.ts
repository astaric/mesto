import { loadLeague, saveLeague, type LeagueSave } from './leagueSave';

export const baseballSave: LeagueSave = loadLeague('baseballLeague');
export function saveBaseball(): void { saveLeague('baseballLeague', baseballSave); }
