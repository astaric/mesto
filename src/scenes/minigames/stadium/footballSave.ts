import { SAVE_KEYS } from '../../../core/storage';
import { loadLeague, saveLeague, type LeagueSave } from './leagueSave';

export const footballSave: LeagueSave = loadLeague(SAVE_KEYS.football);
export function saveFootball(): void { saveLeague(SAVE_KEYS.football, footballSave); }
