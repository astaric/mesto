import { loadLeague, saveLeague, type LeagueSave } from './leagueSave';

export const FOOTBALL_KEY = 'football-save';
export const footballSave: LeagueSave = loadLeague(FOOTBALL_KEY);
export function saveFootball(): void { saveLeague(FOOTBALL_KEY, footballSave); }
