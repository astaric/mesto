import { beforeEach, describe, expect, it } from 'vitest';
import { leave, newOuting, onNewOuting, playing, visit } from './nav';

describe('the trail', () => {
  beforeEach(() => newOuting());

  it('goes back the way it came, won or not', () => {
    visit({ back: { scene: 'CityHub', data: { door: 'portal' } }, stars: 'city:portal' });
    visit({ back: { scene: 'WestTown' }, stars: 'west:gold' });
    expect(leave(true)).toEqual({ scene: 'WestTown' });
    expect(leave(false)).toEqual({ scene: 'CityHub', data: { door: 'portal' } });
  });

  it('a won game may lead on, or leave the screen that opened it too', () => {
    visit({ back: { scene: 'GameSelect' } });
    visit({ back: { scene: 'StageMap', data: { done: 0 } }, won: { scene: 'StageMap', data: { done: 1 } } });
    expect(leave(true)).toEqual({ scene: 'StageMap', data: { done: 1 } });
    visit({ back: { scene: 'StageMap', data: { done: 1 } }, won: 'further' });
    expect(leave(true)).toEqual({ scene: 'GameSelect' });
  });

  it('a game opened inside another keeps its stars key', () => {
    visit({ back: { scene: 'Stadium' }, stars: 'stadium:football' });
    visit({ back: { scene: 'League' } });
    expect(playing()).toBe('stadium:football');
  });

  it('with nowhere to go back to, leads to the town', () => {
    expect(leave(true)).toEqual({ scene: 'CityHub' });
    expect(playing()).toBeUndefined();
  });

  it('a new outing forgets the trail and what was carried', () => {
    visit({ back: { scene: 'Stadium' }, stars: 'stadium:hockey' });
    let carried = true;
    onNewOuting(() => { carried = false; });
    newOuting();
    expect(playing()).toBeUndefined();
    expect(carried).toBe(false);
  });
});
