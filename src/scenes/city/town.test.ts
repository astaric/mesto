import { describe, expect, it } from 'vitest';
import { groups } from '../../core/stages';
import '../games';
import { ROAD_Y, SOUTH_ROAD_END, BODY_H, BOTTOM_BASE, SOUTH_BASE, STREET2_E, CLEARING, FARM_X, FOREST_GATE_Y, MAX_Y, PATH, PATH_X, START, TOP_BASE, WORLD_W, YARD_END, YARD_WALK, exitPoint, inDoorZone, isBlocked, spots, type Rect } from './town';

describe('town', () => {
  it('has exactly one building per stage of the town, matched by id', () => {
    const stageIds = groups.city.stages.map((s) => s.id).sort();
    const spotIds = spots.map((s) => s.id).sort();
    expect(spotIds).toEqual(stageIds);
  });

  it('only the forest is a gate, and it stands at the end of the path', () => {
    const gates = spots.filter((s) => s.kind === 'gate');
    expect(gates.map((g) => g.id)).toEqual(['forest']);
    expect(gates[0]).toMatchObject({ x: PATH_X, base: FOREST_GATE_Y });
  });

  it('the lookout is a tower inside the clearing, and its door can be reached from the front', () => {
    const towers = spots.filter((s) => s.kind === 'tower');
    expect(towers.map((s) => s.id)).toEqual(['lookout']);
    const { x, base } = towers[0];
    expect(x).toBeGreaterThan(CLEARING.x0 + 300);
    expect(x).toBeLessThan(CLEARING.x1);
    expect(base).toBeGreaterThan(CLEARING.y0 + 100);
    expect(base + 60).toBeLessThan(CLEARING.y1);
    expect(isBlocked([], x + 126, base + 60)).toBe(false);
  });

  it('the sawmill is a factory inside the clearing, across the gate from the lookout, with its door reachable from the front', () => {
    const mills = spots.filter((s) => s.kind === 'factory');
    expect(mills.map((s) => s.id)).toEqual(['mill']);
    const { x, base } = mills[0];
    const lookout = spots.find((s) => s.kind === 'tower')!;
    expect(x - 205).toBeGreaterThan(PATH_X + 290 + 35); // clear of the gate's pines
    expect(lookout.x).toBeLessThan(PATH_X);
    expect(x).toBeGreaterThan(PATH_X);
    expect(x + 205 + 30).toBeLessThan(CLEARING.x1);
    expect(base - 430).toBeGreaterThan(CLEARING.y0);
    expect(base + 60).toBeLessThan(CLEARING.y1);
    expect(isBlocked([], x, base + 60)).toBe(false);
  });

  it('buildings in a row do not overlap', () => {
    for (const row of [TOP_BASE, BOTTOM_BASE, SOUTH_BASE].map((b) => spots.filter((s) => s.base === b && (b === TOP_BASE || !s.kind)))) {
      const sorted = [...row].sort((a, b) => a.x - b.x);
      sorted.slice(1).forEach((s, i) => expect(s.x - s.w / 2).toBeGreaterThan(sorted[i].x + sorted[i].w / 2));
    }
  });
});

describe('walking between the buildings of the bottom and south rows', () => {
  // draw.ts blocks a building as its width plus 20 px each side (`walls`), and isBlocked adds 30 px more around every wall.
  const row = spots.filter((s) => !s.kind && (s.base === BOTTOM_BASE || s.base === SOUTH_BASE)).sort((a, b) => a.x - b.x);
  const walls: Rect[] = row.map((s) => ({ x0: s.x - s.w / 2 - 20, y0: s.base - BODY_H, x1: s.x + s.w / 2 + 20, y1: s.base }));
  const ship = spots.find((s) => s.kind === 'ship')!;
  walls.push({ x0: ship.x - 500, y0: ship.base - 330, x1: ship.x + 500, y1: ship.base }); // the pond

  it('leaves a gap the player can cross from the street to the lawn, between any two neighbours', () => {
    for (const base of [BOTTOM_BASE, SOUTH_BASE]) {
      const all = walls.filter((w) => w.y1 === base || (base === BOTTOM_BASE && w.y1 === ship.base)).sort((a, b) => a.x0 - b.x0);
      all.slice(1).forEach((w, i) => {
        const mid = (all[i].x1 + w.x0) / 2;
        for (const y of [base - BODY_H - 40, base - 200, base + 40]) expect(isBlocked(walls, mid, y), `gap at x=${mid}`).toBe(false);
        expect(w.x0 - all[i].x1, `gap at x=${mid}`).toBeGreaterThanOrEqual(150);
      });
    }
  });

  it('the forest path goes on south as a road a player can walk from street 1 to the lawn below the south row', () => {
    for (let y = ROAD_Y; y <= SOUTH_ROAD_END; y += 20) for (const dx of [-120, 0, 120]) expect(isBlocked(walls, PATH_X + dx, y), `y=${y} dx=${dx}`).toBe(false);
  });

  it('the second street ends before the pond, and the south row stands inside it, with its doors reachable', () => {
    for (const s of row.filter((b) => b.base === SOUTH_BASE)) {
      expect(s.x + s.w / 2 + 150).toBeLessThan(STREET2_E);
      expect(isBlocked(walls, s.x, s.base + 60)).toBe(false);
    }
    expect(STREET2_E).toBeLessThan(ship.x - 500);
  });
});

describe('farm yard', () => {
  const farm = ['eggs', 'farm', 'cows', 'sheep', 'pigsty', 'rabbits'];

  it('holds every farm building, inside the world, on the yard ground', () => {
    for (const id of farm) {
      const s = spots.find((b) => b.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.x - s.w / 2, id).toBeGreaterThan(FARM_X);
      expect(s.x + s.w / 2 + 20, id).toBeLessThan(WORLD_W - 90);
    }
    expect(YARD_END).toBeGreaterThan(BOTTOM_BASE);
  });

  it('the animals wander between the rows of buildings, not behind them', () => {
    expect(YARD_WALK.y0).toBeGreaterThan(TOP_BASE);
    expect(YARD_WALK.y1).toBeLessThan(BOTTOM_BASE - 460);
  });

  it('every door can be reached from the front', () => {
    for (const id of farm) {
      const s = spots.find((b) => b.id === id)!;
      expect(isBlocked([], s.x, s.base + 60), id).toBe(false);
    }
  });
});

describe('fishing boat', () => {
  const ship = spots.find((s) => s.kind === 'ship')!;

  it('is the only ship, and its stage is the boat game', () => {
    expect(spots.filter((s) => s.kind === 'ship').map((s) => s.id)).toEqual(['boat']);
    expect(groups.city.stages.find((s) => s.id === 'boat')?.scene).toBe('FishingBoat');
  });

  it('floats in a pond (a rect of x +-500, 330 up) that stays in the world and clear of the octopus house', () => {
    const octopus = spots.find((s) => s.id === 'octopus')!;
    expect(ship.x - 500).toBeGreaterThan(octopus.x + octopus.w / 2 + 20);
    expect(ship.x + 500).toBeLessThan(WORLD_W - 90);
    expect(ship.base + 60).toBeLessThan(MAX_Y);
  });

  it('its door can be reached from the front, and leaving puts the player outside the door zone', () => {
    expect(isBlocked([], ship.x, ship.base + 60)).toBe(false);
    const d = { x: ship.x, y: ship.base };
    const p = exitPoint(d);
    expect(inDoorZone(d, p.x, p.y)).toBe(false);
    expect(isBlocked([], p.x, p.y)).toBe(false);
  });
});

describe('isBlocked', () => {
  const none: Rect[] = [];

  it('the start position is free', () => expect(isBlocked(none, START.x, START.y)).toBe(false));

  it('the edges of the world are solid', () => {
    expect(isBlocked(none, 50, START.y)).toBe(true);
    expect(isBlocked(none, WORLD_W - 50, START.y)).toBe(true);
    expect(isBlocked(none, START.x, MAX_Y + 1)).toBe(true);
  });

  it('north of the street only the path is open', () => {
    expect(isBlocked(none, 300, 300)).toBe(true);
    expect(isBlocked(none, (PATH.x0 + PATH.x1) / 2, 0)).toBe(false);
    expect(isBlocked(none, PATH.x0 - 40, 0)).toBe(true);
  });

  it('walls block with a margin of 30 px', () => {
    const wall: Rect = { x0: 1000, y0: 1000, x1: 1100, y1: 1100 };
    expect(isBlocked([wall], 1050, 1050)).toBe(true);
    expect(isBlocked([wall], 975, 1050)).toBe(true);
    expect(isBlocked([wall], 960, 1050)).toBe(false);
    expect(isBlocked([wall], 1050, 1120)).toBe(false);
  });
});

describe('inDoorZone', () => {
  const plain = { x: 1000, y: 760 };
  const ladder = { x: 1376, y: -1250, wide: true };
  it('a plain door opens only from below', () => {
    expect(inDoorZone(plain, 1000, 780)).toBe(true);
    expect(inDoorZone(plain, 1000, 900)).toBe(false);
    expect(inDoorZone(plain, 1200, 780)).toBe(false);
  });
  it('the lookout ladder opens from the left, the right and below', () => {
    expect(inDoorZone(ladder, 1260, -1200)).toBe(true); // from the left
    expect(inDoorZone(ladder, 1500, -1200)).toBe(true); // from the right
    expect(inDoorZone(ladder, 1376, -1150)).toBe(true); // from below
    expect(inDoorZone(ladder, 1376, -1000)).toBe(false); // far away
  });
  it('leaving a building puts the player outside its door zone, so they do not walk straight back in', () => {
    for (const d of [plain, ladder]) {
      const p = exitPoint(d);
      expect(inDoorZone(d, p.x, p.y)).toBe(false);
    }
    const p = exitPoint(ladder);
    expect(isBlocked([], p.x, p.y)).toBe(false); // and it is in the clearing, not outside the walkable area
  });
  it('the lookout can be reached walking in from the left past its legs', () => {
    const walls = [{ x0: 1338 - 25, y0: -1290, x1: 1338 + 25, y1: -1250 }, { x0: 1162 - 25, y0: -1290, x1: 1162 + 25, y1: -1250 }];
    let x = 1000;
    while (!inDoorZone(ladder, x, -1200) && !isBlocked(walls, x + 5, -1200)) x += 5;
    expect(inDoorZone(ladder, x, -1200)).toBe(true);
  });
});
