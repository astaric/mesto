// Tap-to-walk: where a tap on the town leads and the way there around the buildings. No Phaser in here.

import { MAX_Y, NORTH, WORLD_W, inDoorZone, type DoorZone, type Rect } from './town';

export interface Point { x: number; y: number }

/** A door with the part of the screen its building covers (`area`, world coordinates): tapping there walks to it. */
export interface TapDoor extends DoorZone { area: Rect }

const CELL = 40;
const SAMPLE = 8; // px between the checks along a straight line; below the thinnest wall (a lamp's foot, 14 px)
const COLS = Math.ceil(WORLD_W / CELL);
const ROWS = Math.ceil((MAX_Y + NORTH) / CELL);

/** The door whose building was tapped, the front one (lowest on the screen) if two overlap. */
export function tappedDoor<T extends TapDoor>(doors: T[], x: number, y: number): T | undefined {
  return doors
    .filter((d) => inDoorZone(d, x, y) || (x >= d.area.x0 && x <= d.area.x1 && y >= d.area.y0 && y <= d.area.y1))
    .sort((a, b) => b.y - a.y)[0];
}

/** Where to walk so that the player goes in through `d`. */
export function doorstep(d: DoorZone): Point {
  return { x: d.x, y: d.y + (d.wide ? 60 : 20) };
}

/** Can the player walk from `a` to `b` in a straight line? */
function clear(blocked: (x: number, y: number) => boolean, a: Point, b: Point): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / SAMPLE));
  for (let i = 1; i <= steps; i++) {
    if (blocked(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)) return false;
  }
  return true;
}

/** The corners to walk through from `from` to `to` (`from` not included), as short as a grid search finds. When `to`
 *  cannot be stood on or reached, the way leads as close to it as possible. Empty if there is nowhere closer to go. */
export function findPath(blocked: (x: number, y: number) => boolean, from: Point, to: Point): Point[] {
  if (clear(blocked, from, to)) return [{ ...to }];

  const centre = (n: number): Point => ({ x: (n % COLS + 0.5) * CELL, y: (Math.floor(n / COLS) + 0.5) * CELL - NORTH });
  const cellAt = (p: Point): number =>
    Math.min(ROWS - 1, Math.max(0, Math.floor((p.y + NORTH) / CELL))) * COLS + Math.min(COLS - 1, Math.max(0, Math.floor(p.x / CELL)));
  const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

  // A* over the cell centres; the start cell stands for `from` itself.
  const start = cellAt(from), goal = cellAt(to);
  const point = (n: number): Point => (n === start ? from : centre(n));
  const cost = new Float64Array(COLS * ROWS).fill(Infinity);
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  const done = new Uint8Array(COLS * ROWS);
  const open = new Heap();
  cost[start] = 0;
  open.push(start, dist(from, to));
  let best = start, bestLeft = dist(from, to);

  for (let n = open.pop(); n !== undefined; n = open.pop()) {
    if (done[n]) continue;
    done[n] = 1;
    const p = point(n);
    const left = dist(p, to);
    if (left < bestLeft) { best = n; bestLeft = left; }
    if (n === goal && clear(blocked, p, to)) { best = n; break; }
    const col = n % COLS, row = Math.floor(n / COLS);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const c = col + dx, r = row + dy;
        if ((!dx && !dy) || c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
        const m = r * COLS + c;
        if (done[m]) continue;
        const q = point(m);
        const next = cost[n] + dist(p, q);
        if (next >= cost[m] || !clear(blocked, p, q)) continue;
        cost[m] = next;
        prev[m] = n;
        open.push(m, next + dist(q, to));
      }
    }
  }

  const cells: Point[] = [];
  for (let n = best; n !== start && n >= 0; n = prev[n]) cells.push(centre(n));
  cells.reverse();
  const last = cells[cells.length - 1] ?? from;
  if (clear(blocked, last, to)) cells.push({ ...to });

  // Pull the string tight: skip every corner that can be walked past in a straight line.
  const path: Point[] = [];
  let at = from;
  for (let i = 0; i < cells.length; i++) {
    if (i + 1 < cells.length && clear(blocked, at, cells[i + 1])) continue;
    at = cells[i];
    path.push(at);
  }
  return path;
}

/** Move `step` px from `pos` along `path`, dropping the corners that were reached. */
export function followPath(pos: Point, path: Point[], step: number): Point {
  let { x, y } = pos;
  while (path.length && step > 0) {
    const dx = path[0].x - x, dy = path[0].y - y, d = Math.hypot(dx, dy);
    if (d <= step) {
      ({ x, y } = path.shift()!);
      step -= d;
    } else {
      x += (dx / d) * step;
      y += (dy / d) * step;
      step = 0;
    }
  }
  return { x, y };
}

/** A binary min-heap of cells by score. A cell may be in it more than once; the search skips the stale ones. */
class Heap {
  private readonly items: { n: number; score: number }[] = [];

  push(n: number, score: number): void {
    const a = this.items;
    let i = a.length;
    a.push({ n, score });
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (a[up].score <= score) break;
      a[i] = a[up];
      i = up;
    }
    a[i] = { n, score };
  }

  pop(): number | undefined {
    const a = this.items;
    if (!a.length) return undefined;
    const top = a[0].n, last = a.pop()!;
    if (a.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1].score < a[c].score) c++;
        if (a[c].score >= last.score) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
}
