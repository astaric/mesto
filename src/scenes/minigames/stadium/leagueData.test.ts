import { describe, expect, it } from 'vitest';
import { CLUBS, FOOTBALLERS, ROOKIE, TEAM, clubSquad, isOpen, squadOf } from './leagueData';
import { en } from '../../../test/text';

describe('football league', () => {
  it('every player and club has a name', () => {
    for (const f of FOOTBALLERS) expect(`footballer.${f.id}` in en, f.id).toBe(true);
    for (const c of CLUBS) expect(`club.${c.id}` in en, c.id).toBe(true);
  });

  it('players come in different sizes', () => {
    expect(new Set(FOOTBALLERS.map((f) => f.r)).size).toBeGreaterThan(5);
  });

  it('a bought player replaces a rookie, the dearest one up front', () => {
    expect(squadOf([])).toEqual(Array(TEAM).fill(ROOKIE));
    const squad = squadOf(['mouse', 'king']);
    expect(squad[7].id).toBe('king');
    expect(squad[4].id).toBe('mouse');
    expect(squad[0]).toBe(ROOKIE); // the keeper stays
    expect(squadOf(FOOTBALLERS.map((f) => f.id))).toHaveLength(TEAM);
  });

  it('clubs get better, and open one after the other', () => {
    CLUBS.slice(1).forEach((c, i) => {
      expect(c.speed).toBeGreaterThan(CLUBS[i].speed);
      expect(c.prize).toBeGreaterThan(CLUBS[i].prize);
    });
    expect(clubSquad(1)).toHaveLength(TEAM);
    expect(isOpen(1, 0)).toBe(true);
    expect(isOpen(2, 0)).toBe(false);
    expect(isOpen(2, 1)).toBe(true);
  });

  it('there are sixty different players and fifteen clubs', () => {
    expect(new Set(FOOTBALLERS.map((f) => f.id)).size).toBe(60);
    expect(new Set(CLUBS.map((c) => c.id)).size).toBe(15);
  });
});
