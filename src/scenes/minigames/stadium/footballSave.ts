import { loadLeague, saveLeague, type LeagueSave } from './leagueSave';

export const footballSave: LeagueSave = loadLeague('footballLeague');
export function saveFootball(): void { saveLeague('footballLeague', footballSave); }
