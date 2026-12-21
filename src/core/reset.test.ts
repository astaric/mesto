import { beforeEach, describe, expect, it } from 'vitest';
import { resetProgress } from './reset';
import { earn, profile, saveProfile } from './profile';
import { forestSave, saveForest } from '../scenes/minigames/forest/forestSave';
import { huntSave, saveHunt } from '../scenes/minigames/hunt/huntSave';
import { millSave, saveMill } from '../scenes/minigames/sawmill/millSave';
import { idleSave, saveIdle } from '../scenes/minigames/idle/idleSave';
import { footballSave, saveFootball } from '../scenes/minigames/stadium/footballSave';
import { baseballSave, saveBaseball } from '../scenes/minigames/stadium/baseballSave';
import { readItem, writeItem } from './storage';

describe('resetProgress', () => {
  beforeEach(() => localStorage.clear());

  it('erases everything the games saved but keeps the language', () => {
    writeItem('lang', 'en');
    earn(30);
    profile.petOwned = true; saveProfile();
    forestSave.best = 400; saveForest();
    localStorage.setItem('forest-best', '300');
    huntSave.owned.push('scope'); saveHunt();
    millSave.logs = 3; saveMill();
    idleSave.level = 7; saveIdle();
    footballSave.beaten = 2; saveFootball();
    baseballSave.beaten = 1; saveBaseball();
    expect(readItem('save')).not.toBeNull();
    resetProgress();
    expect(readItem('save')).toBeNull();
    expect(readItem('forest-best')).toBeNull();
    expect(readItem('lang')).toBe('en');
  });
});
