import { describe, expect, it } from 'vitest';
import { doorstep, findPath, followPath, tappedDoor, type Point, type TapDoor } from './path';
import { BODY_H, BOTTOM_BASE, SOUTH_BASE, START, TOP_BASE, WORLD_W, inDoorZone, isBlocked, spots, type Rect } from './town';

// the plain buildings, blocked as draw.ts blocks them
const walls: Rect[] = spots.filter((s) => !s.kind)
  .map((s) => ({ x0: s.x - s.w / 2 - 20, y0: s.base - BODY_H, x1: s.x + s.w / 2 + 20, y1: s.base }));
const blocked = (x: number, y: number): boolean => isBlocked(walls, x, y);
const door = (id: string): TapDoor => {
  const s = spots.find((b) => b.id === id)!;
  return { x: s.x, y: s.base, area: { x0: s.x - s.w / 2, y0: s.base - BODY_H, x1: s.x + s.w / 2, y1: s.base } };
};

/** Walks the path in small steps and fails if any of them lands in a wall. */
function walk(from: Point, path: Point[], solid = blocked): Point {
  let p = from;
  const left = [...path];
  while (left.length) {
    p = followPath(p, left, 9);
    expect(solid(p.x, p.y), `at ${p.x},${p.y}`).toBe(false);
  }
  return p;
}

describe('findPath', () => {
  it('goes straight when nothing is in the way', () => {
    expect(findPath(blocked, START, { x: 900, y: 1100 })).toEqual([{ x: 900, y: 1100 }]);
  });

  it('goes around buildings to the door of one on another street', () => {
    for (const id of ['school', 'pizza', 'octopus', 'rabbits', 'eggs']) {
      const to = doorstep(door(id));
      const end = walk(START, findPath(blocked, START, to));
      expect(end, id).toEqual(to);
    }
  });

  it('gets as close as it can to a spot nobody can stand on', () => {
    const inside = { x: 2320, y: BOTTOM_BASE - 30 }; // in the octopus house
    const end = walk(START, findPath(blocked, START, inside));
    expect(Math.hypot(end.x - inside.x, end.y - inside.y)).toBeLessThan(100);

    const edge = walk(START, findPath(blocked, START, { x: WORLD_W + 500, y: 1050 }));
    expect(edge.x).toBeGreaterThan(WORLD_W - 150);
  });

  it('does not step over a thin wall such as a lamp', () => {
    const lamp: Rect = { x0: 886, y0: TOP_BASE + 76, x1: 914, y1: TOP_BASE + 90 };
    const solid = (x: number, y: number): boolean => isBlocked([lamp], x, y);
    const from = { x: 900, y: 1000 }, to = { x: 900, y: TOP_BASE + 30 };
    expect(walk(from, findPath(solid, from, to), solid)).toEqual(to);
  });

  it('can be told to stay out of other doors, so that the player does not walk into one on the way', () => {
    const others = spots.filter((s) => !s.kind && s.id !== 'fish').map((s) => door(s.id));
    const solid = (x: number, y: number): boolean => blocked(x, y) || others.some((d) => inDoorZone(d, x, y));
    const from = { x: 300, y: TOP_BASE + 30 };
    expect(walk(from, findPath(solid, from, doorstep(door('fish'))), solid)).toEqual(doorstep(door('fish')));
  });
});

describe('tapping a building', () => {
  const doors = [door('checkout'), door('school')];

  it('picks the door of the building under the finger, and nothing on open ground', () => {
    expect(tappedDoor(doors, 520, TOP_BASE - 300)).toBe(doors[0]);
    expect(tappedDoor(doors, 1250, SOUTH_BASE - 100)).toBe(doors[1]);
    expect(tappedDoor(doors, 900, 1100)).toBeUndefined();
  });

  it('the doorstep is inside the door zone, for plain and wide doors', () => {
    for (const d of [door('checkout'), { x: 1376, y: -1250, wide: true }]) {
      const p = doorstep(d);
      expect(inDoorZone(d, p.x, p.y)).toBe(true);
    }
  });
});
