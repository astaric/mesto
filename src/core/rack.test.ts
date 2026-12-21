import { describe, expect, it } from 'vitest';
import { rackTap, type Rack } from './rack';

type Id = 'pistol' | 'laser';
const rack = (): Rack<Id> => ({ owned: ['pistol'], weapon: 'pistol' });
const rich = (): boolean => true;
const poor = (): boolean => false;
const never = (): boolean => { throw new Error('nothing to pay'); };

describe('rackTap', () => {
  it('takes an owned weapon along for nothing', () => {
    const r: Rack<Id> = { owned: ['pistol', 'laser'], weapon: 'pistol' };
    expect(rackTap(r, 'laser', 90, never, false)).toBe('equipped');
    expect(r.weapon).toBe('laser');
  });

  it('buys and takes along', () => {
    const r = rack();
    expect(rackTap(r, 'laser', 90, rich)).toBe('bought');
    expect(r).toEqual({ owned: ['pistol', 'laser'], weapon: 'laser' });
  });

  it('changes nothing without the coins or before it is on sale', () => {
    const r = rack();
    expect(rackTap(r, 'laser', 90, poor)).toBe('poor');
    expect(rackTap(r, 'laser', 90, never, false)).toBe('locked');
    expect(r).toEqual(rack());
  });
});
