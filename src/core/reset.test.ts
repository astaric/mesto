import { beforeEach, describe, expect, it } from 'vitest';
import { resetProgress } from './reset';
import { earn, profile, saveProfile } from './profile';
import { forestSave, saveForest } from '../scenes/minigames/forest/forestSave';
import { huntSave, saveHunt } from '../scenes/minigames/hunt/huntSave';
import { millSave, saveMill } from '../scenes/minigames/sawmill/millSave';
import { idleSave, saveIdle } from '../scenes/minigames/idle/idleSave';
import { footballSave, saveFootball } from '../scenes/minigames/stadium/footballSave';
import { baseballSave, saveBaseball } from '../scenes/minigames/stadium/baseballSave';
import { readItem, writeItem, SAVE_KEYS } from './storage';

describe('resetProgress', () => {
  beforeEach(() => localStorage.clear());

  it('erases coins, the pet and the forest save but keeps the language', () => {
    writeItem('lang', 'en');
    earn(30);
    profile.petOwned = true; saveProfile();
    forestSave.best = 400; saveForest();
    writeItem('forest-best', '300');
    huntSave.owned.push('scope'); saveHunt();
    millSave.logs = 3; saveMill();
    idleSave.level = 7; saveIdle();
    footballSave.beaten = 2; saveFootball();
    baseballSave.beaten = 1; saveBaseball();
    expect(readItem('baseball-save')).not.toBeNull();
    expect(readItem('football-save')).not.toBeNull();
    expect(readItem('idle-save')).not.toBeNull();
    expect(readItem('mill-save')).not.toBeNull();
    expect(readItem('profile')).not.toBeNull();
    expect(readItem('hunt-save')).not.toBeNull();
    resetProgress();
    expect(readItem('hunt-save')).toBeNull();
    expect(readItem('mill-save')).toBeNull();
    expect(readItem('idle-save')).toBeNull();
    expect(readItem('football-save')).toBeNull();
    expect(readItem('baseball-save')).toBeNull();
    expect(readItem('profile')).toBeNull();
    expect(readItem('forest-save')).toBeNull();
    expect(readItem('forest-best')).toBeNull();
    expect(readItem('lang')).toBe('en');
  });

  it('erases every key the game can save under', () => {
    for (const key of Object.values(SAVE_KEYS)) writeItem(key, '1');
    resetProgress();
    for (const key of Object.values(SAVE_KEYS)) expect(readItem(key), key).toBeNull();
  });
});
