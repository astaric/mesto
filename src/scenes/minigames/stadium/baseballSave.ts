import { SAVE_KEYS } from '../../../core/storage';
import { loadLeague, saveLeague, type LeagueSave } from './leagueSave';

export const baseballSave: LeagueSave = loadLeague(SAVE_KEYS.baseball);
export function saveBaseball(): void { saveLeague(SAVE_KEYS.baseball, baseballSave); }
