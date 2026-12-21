// The lookout hunt as it is played, without Phaser: the deer, the carcasses, the hunter, the dog and the fingers on
// the screen, moved on by `update()`. The scene (`HuntLookout`) draws what is here and does the sounds and effects
// the events ask for. The plain rules are in huntLogic.ts.
import type Phaser from 'phaser';
import { W, BLEED } from '../../../core/layout';
import { clock } from '../../../core/clock';
import { between, clamp, floatBetween, type Random } from '../../../core/random';
import { earn } from '../../../core/profile';
import { starsFor } from '../../../core/stars';
import {
  SHOOT_GOAL, DEER_HP, Magazine, canClimbDown, deerToSpawn, hasLeft, isWon, leaveDir, newHunt, onDeliver, onDogDeliver,
  onDogPickUp, onKill, onPickUp, pickTarget, stepToward,
} from './huntLogic';
import type { HuntWeapon } from './huntWeapons';

export const HORIZON = 700;               // y of the far edge of the grass
export const FRONT = 1480;                // y of the near edge
export const PAD = BLEED;                 // the scenery reaches this far left and right of the screen: the view follows you on the ground
export const TX = 270;                    // the lookout: centre x ...
export const FOOT = 1230;                 // ... and the y of the ground it stands on
export const LADDER = { x: TX + 220, y: 1250 };         // the foot of the ladder (y is the depth you stand at on the ground)
export const FIELD = { x0: 200, x1: W - 120, y0: HORIZON + 90, y1: FRONT - 30 }; // where the deer may be
const HZ_MIN = FIELD.y0 + 100;     // how far forward you can walk on the ground
export const BEHIND = FRONT + 70;  // things this far down the screen are behind you
export const DEER_K = 0.5;         // sprite scale: the art is rasterised at 1.5x (Boot), so this is relative to that
/** The deer picture as a texture (deer-1.svg, 360x320, at 1.5x): what a shot is aimed at. */
export const DEER_ART = { w: 540, h: 480 };
const HERD = 3;                    // deer on the meadow at once
const SPAWN_EVERY_MS = 2500;       // a missing deer walks in from the forest this often (while fewer than HERD)
const WALK = 820;
const WALK_CARRYING = 560;
const PICKUP_R = 170;              // how close you must be to a deer to pick it up: sideways ...
const PICKUP_Z = 150;              // ... and in depth
const DELIVER_R = 170;
const DELIVER_Z = 200;
const UP_R = 230;
const DOG_SPEED = 620;
const DOG_HOME = { x: LADDER.x + 70, z: LADDER.y };   // where the dog waits: at the foot of the ladder
export const COINS_PER_DEER = 1;
export const COINS_PER_DELIVERY = 2;
const WIN_DELAY_MS = 700;

/** Perspective scale of things standing at screen y. */
export const sc = (y: number): number => 0.45 + ((y - HORIZON) / (FRONT - HORIZON)) * 0.8;

export interface Deer {
  x: number; y: number;      // on the meadow: sideways and in depth
  tx: number; ty: number;
  wait: number;
  phase: number;
  moving: boolean;
  running: boolean;
  bob: number;               // how far it is off the ground in its stride
  vx: number;
  fleeT: number;
  fleeX: number; fleeY: number;
  hp: number;
  dripT: number;             // seconds until a wounded deer drips blood again
  leaving: boolean;          // running off the meadow because the hunter came down
  entering: boolean;         // walking in from the forest (outside the meadow) to its first spot on it
  leaveX: number; leaveY: number;
}

export interface Carcass { x: number; y: number; flip: boolean; gone: boolean }

/** The hunting dog (the 'hound' pet): it fetches the deer you shoot, one at a time, and brings them to the lookout. */
export interface Dog {
  x: number; z: number;
  state: 'wait' | 'out' | 'back';
  target: Carcass | null;
  moving: boolean;
  phase: number;
  vx: number;
}

export type Mode = 'tower' | 'ground';

export type HuntEvent =
  | { type: 'spawn'; deer: Deer; fromTrees: boolean }
  | { type: 'gone'; deer: Deer }                       // ran off the meadow, or fell
  | { type: 'wounded'; deer: Deer }
  | { type: 'bleed'; deer: Deer; drops: number }
  | { type: 'carcass'; carcass: Carcass; falls: boolean }
  | { type: 'taken'; carcass: Carcass }
  | { type: 'shot'; x: number; y: number }
  | { type: 'dry' }                                    // a tap on a rifle that is reloading
  | { type: 'killed' }
  | { type: 'climbed' }                                // down or up: `mode` says which
  | { type: 'picked' }
  | { type: 'delivered' }
  | { type: 'dogPicked' }
  | { type: 'dogDelivered' }
  | { type: 'over' }                                   // the hunt is won: nothing more happens
  | { type: 'won'; stars: number };                    // ... and it is time to say so

export interface HuntOptions {
  weapon: HuntWeapon;
  emit: (e: HuntEvent) => void;
  /** What of the meadow's width is on the screen: its left edge (zero or negative) and width. */
  view?: () => { x: number; width: number };
  dog?: boolean;
  /** Deer already shot and lying on the meadow (dev only). */
  preShot?: number;
  random?: Random;
}

export class HuntSim {
  readonly state = newHunt();
  readonly mag: Magazine;
  readonly weapon: HuntWeapon;
  mode: Mode = 'tower';
  done = false;
  deer: Deer[] = [];
  /** The deer lying on the meadow, waiting to be fetched. */
  carcasses: Carcass[] = [];
  readonly dog: Dog | null;
  hx = LADDER.x;   // where you stand on the meadow when on the ground: sideways ...
  hz = LADDER.y;   // ... and in depth (small = further from the viewer's start, i.e. walked forward)
  oy = 0;          // how far the things on the meadow are pushed down the screen by walking forward
  lookX = 0;       // how far to the side the view looks
  /** How hard the stick is pushed, while that walks you; 0 standing. */
  walking = 0;

  private hold: { id: number; x: number; y: number } | null = null;
  private readonly time = clock();
  private sinceSpawn = 0;
  private readonly emit: (e: HuntEvent) => void;
  private readonly view: () => { x: number; width: number };
  private readonly random: Random;
  private readonly preShot: number;

  constructor({ weapon, emit, view = () => ({ x: 0, width: W }), dog = false, preShot = 0, random = Math.random }: HuntOptions) {
    this.weapon = weapon;
    this.mag = new Magazine(weapon);
    this.emit = emit;
    this.view = view;
    this.random = random;
    this.preShot = Math.max(0, Math.min(SHOOT_GOAL - 1, preShot));
    this.dog = dog ? { x: DOG_HOME.x, z: DOG_HOME.z, state: 'wait', target: null, moving: false, phase: 0, vx: 1 } : null;
  }

  /** Put the deer on the meadow. Call once, when whatever draws the events is ready. */
  start(): void {
    for (let i = 0; i < this.preShot; i++) {
      onKill(this.state);
      this.addCarcass(between(this.random, FIELD.x0 + 100, FIELD.x1), between(this.random, FIELD.y0, FIELD.y1), this.random() < 0.5, false);
    }
    for (let n = deerToSpawn(this.state, 0, HERD); n > 0; n--) this.spawn(true);
  }

  /** Screen y of something standing at depth `z` on the meadow. */
  sy(z: number): number { return z - this.oy; }

  // ---------- what the HUD shows ----------

  /** The climb button: down in the lookout, up at the foot of the ladder, nothing elsewhere. */
  get button(): 'down' | 'up' | null {
    if (this.mode === 'tower') return canClimbDown(this.state) ? 'down' : null;
    return !this.state.carrying && Math.abs(this.hx - LADDER.x) < UP_R && Math.abs(this.hz - LADDER.y) < DELIVER_Z ? 'up' : null;
  }

  /** What to do with the deer: deliver the one on your back, or go and fetch one. */
  get prompt(): 'deliver' | 'fetch' | null {
    const s = this.state;
    if (s.carrying) return 'deliver';
    // with a hunting dog nobody has to be told to fetch: the dog does it
    return !this.dog && s.lying > 0 && canClimbDown(s) ? 'fetch' : null;
  }

  /** On the ground: the arrows towards what you are after (the nearest deer to fetch, or the ladder) while it is out of
   *  sight: left, right, or down when it is behind you. */
  get arrows(): { left: boolean; right: boolean; behind: boolean } {
    const none = { left: false, right: false, behind: false };
    if (this.mode !== 'ground') return none;
    let target: { x: number; z: number } | null = null;
    if (this.state.carrying) target = { x: LADDER.x, z: LADDER.y };
    else {
      const c = this.nearest(this.hx, this.hz);
      if (c) target = { x: c.x, z: c.y };
    }
    if (!target) return none;
    const view = this.view();
    const sx = target.x - (view.x + this.lookX);
    const left = sx < 0, right = sx > view.width;
    return { left, right, behind: this.sy(target.z) > BEHIND && !left && !right };
  }

  // ---------- input ----------

  /** Take the fingers from a scene's input. */
  listen(input: Phaser.Input.InputPlugin): void {
    input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      // a tap on a button is not a shot
      if (this.done || this.mode !== 'tower' || over.length > 0) return;
      if (this.weapon.auto) this.hold = { id: p.id, x: p.worldX, y: p.worldY };
      this.shoot(p.worldX, p.worldY);
    });
    input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.hold && this.hold.id === p.id) { this.hold.x = p.worldX; this.hold.y = p.worldY; }
    });
    input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.hold && this.hold.id === p.id) this.hold = null;
    });
  }

  /** The climb button was tapped. */
  climb(): void {
    if (this.done) return;
    if (this.mode === 'tower') {
      this.mode = 'ground';
      this.hx = LADDER.x; this.hz = LADDER.y;
      this.hold = null;
      this.moveView();
      this.emit({ type: 'climbed' });
      for (const d of this.deer) {                       // climbing down: all the other deer run off the meadow
        const v = leaveDir(d.x, d.y, this.hx, this.hz);
        d.leaving = true; d.entering = false; d.leaveX = v.x; d.leaveY = v.y;
      }
    } else if (!this.state.carrying) {
      this.mode = 'tower';
      this.lookX = 0;
      this.walking = 0;
      this.moveView();
      this.emit({ type: 'climbed' });
    }
  }

  private shoot(wx: number, wy: number): void {
    if (this.done || this.mode !== 'tower') return;
    if (!this.mag.fire(this.time.now)) {
      if (this.mag.reloading && !this.weapon.auto) this.emit({ type: 'dry' });
      return;
    }
    this.emit({ type: 'shot', x: wx, y: wy });
    const targets = this.deer.map((d) => {
      const sy = this.sy(d.y), k = sc(sy);
      return { x: d.x, y: sy - d.bob - DEER_ART.h * DEER_K * k * 0.45, scale: k };
    });
    const i = pickTarget(targets, wx, wy, this.weapon.radius);
    this.startle(wx, wy, 450, 1.2);   // the shot scares the deer around it
    if (i >= 0) this.damage(this.deer[i], this.weapon.dmg, wx, wy);
    else this.state.misses += 1;
  }

  // ---------- deer ----------

  /** `anywhere`: the herd standing on the meadow at the start. Otherwise a new deer walks in from the forest: from
   *  behind the trees at the far end, or in from the left or right edge, to a spot on the meadow. */
  private spawn(anywhere: boolean): void {
    const rnd = this.random;
    let x: number, y: number, tx: number, ty: number;
    let fromTrees = false;
    if (anywhere) {
      x = tx = between(rnd, FIELD.x0 + 250, FIELD.x1);
      y = ty = between(rnd, FIELD.y0, FIELD.y1);
    } else {
      tx = between(rnd, FIELD.x0 + 250, FIELD.x1 - 100);
      ty = between(rnd, FIELD.y0 + 20, FIELD.y1);
      const side = rnd();
      if (side < 0.4) { fromTrees = true; x = tx + between(rnd, -250, 250); y = HORIZON + 25; }
      else { x = side < 0.7 ? FIELD.x0 - 150 + this.view().x : FIELD.x1 + 300 - this.view().x; y = ty; }
    }
    const deer: Deer = {
      x, y, tx, ty, wait: rnd() * 2, phase: rnd() * 4, moving: false, running: false, bob: 0, vx: tx >= x ? 1 : -1,
      fleeT: 0, fleeX: -1, fleeY: 0, hp: DEER_HP, dripT: 0, leaving: false, leaveX: 1, leaveY: 0, entering: !anywhere,
    };
    this.deer.push(deer);
    this.emit({ type: 'spawn', deer, fromTrees });
  }

  /** Make the deer within `r` px of (sx, sy) run away from that point for `secs`. */
  private startle(sx: number, sy: number, r: number, secs: number): void {
    for (const d of this.deer) {
      const dx = d.x - sx, dy = (d.y - sy) * 2;
      const dist = Math.hypot(dx, dy);
      if (dist > r) continue;
      d.fleeT = Math.max(d.fleeT, secs);
      d.fleeX = dx / (dist || 1) || -1;
      d.fleeY = dy / (dist || 1) / 2;
    }
  }

  /** A hit: with HP left the deer is wounded and bolts away from the shot, otherwise it falls. */
  private damage(d: Deer, dmg: number, shotX: number, shotY: number): void {
    d.hp -= dmg;
    if (d.hp <= 0) { this.kill(d); return; }
    this.emit({ type: 'wounded', deer: d });
    this.emit({ type: 'bleed', deer: d, drops: 7 });
    d.fleeT = 1.8;
    d.fleeX = (Math.sign(d.x - shotX) || -1) * 0.9;
    d.fleeY = (Math.sign(this.sy(d.y) - shotY) || 1) * 0.4;
  }

  /** A deer that ran off the meadow, or fell, is off it. */
  private remove(d: Deer): void {
    this.deer = this.deer.filter((x) => x !== d);
    this.emit({ type: 'gone', deer: d });
  }

  private kill(d: Deer): void {
    this.remove(d);
    onKill(this.state);
    earn(COINS_PER_DEER);
    this.addCarcass(d.x, d.y, d.vx < 0, true);
    this.emit({ type: 'killed' });
    this.checkWin();
  }

  private addCarcass(x: number, y: number, flip: boolean, falls: boolean): void {
    const carcass: Carcass = { x, y, flip, gone: false };
    this.carcasses.push(carcass);
    this.emit({ type: 'carcass', carcass, falls });
  }

  private updateDeer(d: Deer, dt: number): void {
    const rnd = this.random;
    let vx = 0, vy = 0;
    if (d.leaving) {
      const sp = 720 * Math.max(0.7, sc(this.sy(d.y)));
      vx = d.leaveX * sp; vy = d.leaveY * sp * 0.6;
      d.moving = true;
    } else if (d.entering) {                          // still in the forest: walk to the meadow (shots do not scare it yet)
      const ex = d.tx - d.x, ey = d.ty - d.y, dist = Math.hypot(ex, ey) || 1;
      const sp = 170 * sc(d.y);
      vx = (ex / dist) * sp; vy = (ey / dist) * sp * 0.6; d.moving = true;
      if (d.x >= FIELD.x0 && d.x <= FIELD.x1 && d.y >= FIELD.y0) { d.entering = false; d.fleeT = 0; d.wait = floatBetween(rnd, 0.5, 2); }
    } else if (d.fleeT > 0) {
      d.fleeT -= dt;
      const sp = 560 * sc(d.y);
      vx = d.fleeX * sp; vy = d.fleeY * sp * 0.6;
      d.moving = true;
      if ((d.x <= FIELD.x0 && d.fleeX < 0) || (d.x >= FIELD.x1 && d.fleeX > 0)) d.fleeX = -d.fleeX;
      if ((d.y <= FIELD.y0 && d.fleeY < 0) || (d.y >= FIELD.y1 && d.fleeY > 0)) d.fleeY = -d.fleeY;
    } else if (d.wait > 0) {
      d.wait -= dt;
      d.moving = false;
      if (d.wait <= 0) {
        d.tx = clamp(d.x + between(rnd, -450, 450), FIELD.x0, FIELD.x1);
        d.ty = clamp(d.y + between(rnd, -200, 200), FIELD.y0, FIELD.y1);
      }
    } else {
      const ex = d.tx - d.x, ey = d.ty - d.y;
      const dist = Math.hypot(ex, ey);
      if (dist < 12) { d.wait = floatBetween(rnd, 1, 3.5); d.moving = false; }
      else {
        const sp = (d.hp < DEER_HP ? 70 : 110) * sc(d.y);   // a wounded deer limps
        vx = (ex / dist) * sp; vy = (ey / dist) * sp * 0.6; d.moving = true;
      }
    }
    if (d.leaving) {                                  // no fence: they run out of the meadow and are gone
      d.x += vx * dt; d.y += vy * dt;
      const left = this.view().x;
      if (hasLeft(d.x, d.y, { ...FIELD, x0: FIELD.x0 + left, x1: FIELD.x1 - left })) { this.remove(d); return; }
    } else if (d.entering) {
      d.x += vx * dt; d.y += vy * dt;
    } else {
      d.x = clamp(d.x + vx * dt, FIELD.x0, FIELD.x1);
      d.y = clamp(d.y + vy * dt, FIELD.y0, FIELD.y1);
    }
    if (Math.abs(vx) > 5) d.vx = Math.sign(vx);

    d.running = d.leaving || d.fleeT > 0;
    if (d.moving) d.phase += dt * (d.running ? 11 : 4);
    else d.phase = Math.floor(d.phase / 2) * 2;      // stand on frame 1
    const sy = this.sy(d.y), k = sc(sy);
    if (d.hp < DEER_HP && d.moving && sy <= BEHIND) {                // a wounded deer leaves a trail of blood
      d.dripT -= dt;
      if (d.dripT <= 0) { d.dripT = 0.3; this.emit({ type: 'bleed', deer: d, drops: 1 }); }
    }
    d.bob = d.moving ? Math.abs(Math.sin(d.phase * Math.PI)) * (d.running ? 16 : 5) * k : 0;
  }

  // ---------- carrying ----------

  /** The nearest deer lying on the meadow (depth distance counts double). */
  private nearest(x: number, z: number): Carcass | undefined {
    const dist = (c: Carcass): number => Math.hypot(c.x - x, (c.y - z) * 2);
    return this.carcasses.length ? this.carcasses.reduce((a, b) => (dist(b) < dist(a) ? b : a)) : undefined;
  }

  /** A carcass is lifted off the meadow, by the hunter or by the dog. */
  private take(c: Carcass): void {
    this.carcasses = this.carcasses.filter((k) => k !== c);
    c.gone = true;
    this.emit({ type: 'taken', carcass: c });
  }

  private updateDog(dt: number): void {
    const g = this.dog;
    if (!g) return;
    g.moving = false;
    if (!this.done) {
      if (g.state === 'wait' && this.carcasses.length) {
        g.target = this.nearest(g.x, g.z)!;
        g.state = 'out';
      }
      if (g.state === 'out') {
        if (!g.target || g.target.gone) { g.target = null; g.state = 'wait'; }   // the hunter took it
        else {
          const m = stepToward(g.x, g.z, g.target.x, g.target.y, DOG_SPEED, dt);
          g.moving = true;
          if (m.x !== g.x) g.vx = Math.sign(m.x - g.x);
          g.x = m.x; g.z = m.z;
          if (m.arrived && onDogPickUp(this.state)) {
            this.take(g.target);
            g.target = null; g.state = 'back';
            this.emit({ type: 'dogPicked' });
          }
        }
      } else if (g.state === 'back') {
        const m = stepToward(g.x, g.z, DOG_HOME.x, DOG_HOME.z, DOG_SPEED, dt);
        g.moving = true;
        if (m.x !== g.x) g.vx = Math.sign(m.x - g.x);
        g.x = m.x; g.z = m.z;
        if (m.arrived && onDogDeliver(this.state)) {
          g.state = 'wait';
          earn(COINS_PER_DELIVERY);
          this.emit({ type: 'dogDelivered' });
          this.checkWin();
        }
      }
    }
    if (g.moving) g.phase += dt * 12; else g.phase = 0;
  }

  private tryPickUp(): void {
    if (this.state.carrying) return;
    const c = this.carcasses.find((k) => Math.abs(k.x - this.hx) < PICKUP_R && Math.abs(k.y - this.hz) < PICKUP_Z);
    if (!c || !onPickUp(this.state)) return;
    this.take(c);
    this.emit({ type: 'picked' });
  }

  private tryDeliver(): void {
    if (!this.state.carrying) return;
    if (Math.abs(this.hx - LADDER.x) > DELIVER_R || Math.abs(this.hz - LADDER.y) > DELIVER_Z) return;
    if (!onDeliver(this.state)) return;
    earn(COINS_PER_DELIVERY);
    this.emit({ type: 'delivered' });
    this.checkWin();
  }

  private checkWin(): void {
    if (this.done || !isWon(this.state)) return;
    this.done = true;
    this.lookX = 0;
    this.hold = null;
    this.emit({ type: 'over' });
    this.time.after(WIN_DELAY_MS, () => this.emit({ type: 'won', stars: starsFor(this.state.misses, [20, 50]) }));
  }

  // ---------- loop ----------

  /** Where you stand moves the meadow down the screen (nothing is pushed up in the lookout). */
  private moveView(): void { this.oy = this.mode === 'ground' ? this.hz - FRONT : 0; }

  private updateHunter(dt: number, stick: { x: number; y: number }): void {
    if (this.mode === 'tower') return;
    const mag = Math.hypot(stick.x, stick.y);
    this.walking = !this.done && mag > 0.15 ? mag : 0;
    if (this.walking) {
      const speed = this.state.carrying ? WALK_CARRYING : WALK;
      this.hx = clamp(this.hx + stick.x * speed * dt, 120, W - 120);
      this.hz = clamp(this.hz + stick.y * speed * 0.5 * dt, HZ_MIN, FRONT);   // stick up = forward = smaller z
    }
    if (!this.done) this.lookX = this.hx - W / 2;   // the view follows you
    this.tryPickUp();
    this.tryDeliver();
  }

  /** Move everything on by `delta` ms; `stick` is where the walking stick is pushed. */
  update(delta: number, stick: { x: number; y: number } = { x: 0, y: 0 }): void {
    const dt = Math.min(delta, 50) / 1000;
    this.time.update(delta);
    this.sinceSpawn += delta;
    for (; this.sinceSpawn >= SPAWN_EVERY_MS; this.sinceSpawn -= SPAWN_EVERY_MS) {
      if (!this.done && this.mode === 'tower' && deerToSpawn(this.state, this.deer.length, HERD) > 0) this.spawn(false);
    }
    this.mag.update(dt);
    this.updateHunter(dt, stick);
    this.moveView();
    this.updateDog(dt);
    for (const d of [...this.deer]) this.updateDeer(d, dt);
    if (this.hold && this.weapon.auto && !this.done) this.shoot(this.hold.x, this.hold.y);
  }
}
