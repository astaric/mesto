import { beforeEach, describe, expect, it } from 'vitest';
import { bankStars, buildingStars, earned, groups, starKey, starsEarned, totalStars, type GroupId } from '../core/stages';
import './games';
import { artKeys } from '../test/art';
import { en } from '../test/text';

const ids = Object.keys(groups) as GroupId[];

describe('stage data', () => {
  it.each(ids)('%s: stage ids are unique', (id) => {
    const seen = groups[id].stages.map((s) => s.id);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it.each(ids)('%s: every stage icon is an art file and every label is translated', (id) => {
    for (const s of groups[id].stages) {
      expect(artKeys.has(s.icon), `${id}/${s.id} icon ${s.icon}`).toBe(true);
      expect(s.label in en, `${id}/${s.id} label ${s.label}`).toBe(true);
    }
  });

  it('every door with stages inside points at groups that have them, and opens their map or lobby', () => {
    for (const id of ids) {
      for (const s of groups[id].stages) {
        for (const inner of s.inside ?? []) expect(groups[inner]?.stages.length, `${id}/${s.id}`).toBeGreaterThan(0);
        if (s.scene === 'StageMap') expect(s.data).toEqual({ group: s.inside![0] });
        else if (s.inside?.length === 1) expect(s.scene).toBe(groups[s.inside[0]].lobby);
      }
    }
  });
});

describe('stars', () => {
  beforeEach(() => { for (const key of Object.keys(earned)) delete earned[key]; });

  it('are keyed by group and stage', () => {
    expect(starKey('farm', 'pigs')).toBe('farm:pigs');
  });

  it('keeps only the best result of a stage, 0 to 3', () => {
    bankStars('city:checkout', 2); bankStars('city:checkout', 1); bankStars('city:checkout', 2);
    expect(starsEarned('city', 'checkout')).toBe(2);
    bankStars('city:checkout', 3);
    bankStars('city:sweets', 3);
    expect(totalStars()).toBe(6);
    bankStars('city:sweets', 99);
    bankStars(undefined, 3);
    expect(totalStars()).toBe(6);
  });

  it('a door shows its stage, or the average of what is inside', () => {
    const door = (id: string) => groups.city.stages.find((s) => s.id === id)!;
    bankStars('city:pets', 2);
    expect(buildingStars(door('pets'))).toBe(2);
    for (const s of groups.farm.stages) bankStars(starKey('farm', s.id), 3);
    expect(buildingStars(door('farm'))).toBe(3);
    for (const s of groups.rome.stages) bankStars(starKey('rome', s.id), 2);
    expect(buildingStars(door('portal'))).toBe(1); // rome 2, west 0
  });
});
