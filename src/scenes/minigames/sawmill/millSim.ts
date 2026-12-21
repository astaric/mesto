// The sawmill as it is played, without Phaser: walking the street with the axe spinning, the trees, going in and out of
// the buildings, the taps inside them and the workers, moved on by `update()`. The scene (`Sawmill`) draws what is here
// and does the sounds and effects the events ask for. The plain rules are in millLogic.ts, the street in millWorld.ts.
import type Phaser from 'phaser';
import { inside } from '../../../core/box';
import { clock, type Timer } from '../../../core/clock';
import { earn, spend } from '../../../core/profile';
import { W } from '../../../core/layout';
import { GEAR, PRODUCTS, WORKERS, type GearKind, type ProductId, type WorkerKind } from './millData';
import {
  buyGear, buyWorker, cancelJob, chopHit, closeBench, gearCost, goalsReached, hammerTap, loadBench, millStars, newBench,
  newClocks, newJob, newTree, sawTap, sellAll, sellOne, startJob, workerCost, workersTick,
  type MillSave, type Tree,
} from './millLogic';
import { millSave, saveMill } from './millSave';
import { HAMMER_ZONE, SAW_ZONE, SELL_ALL, gearRow, sellCard, workCard, workerRow } from './millLayout';
import {
  BASE, FOREST_X1, HIT_COOLDOWN, REGROW, START, TREE_HIT_RADIUS,
  axeStats, bladePoints, doorAt, exitPoint, isBlocked, touches, treeSpots, type Place,
} from './millWorld';

export const SPEED = 520;
export const CHEST = 110;      // how far above the player's feet the axe spins
/** Where the lumberjack waits, at the forest's edge. */
export const LUMBERJACK = { x: FOREST_X1 - 120, y: BASE + 270 };
const LUMBERJACK_WALK_MS = 600;
export const FALL_MS = 500;    // a felled tree topples ...
export const GROW_MS = 600;    // ... and after REGROW seconds grows again
const HAMMERED_MS = 700;       // a finished product is shown off this long

/** A standing tree is chopped; `cool` is how long until the axe can hit it again. */
export interface SimTree { x: number; y: number; wood: Tree; standing: boolean; cool: number }

/** A thing in the shop that was too dear, or a product there are not enough planks for. */
export type Refused = { kind: 'gear'; id: GearKind } | { kind: 'worker'; id: WorkerKind } | { kind: 'product'; id: ProductId };

export type MillEvent =
  | { type: 'enter'; place: Place }
  | { type: 'exit' }
  | { type: 'sync' }                        // the stock, money or equipment changed: redraw (and it is saved)
  | { type: 'goal'; goal: number }          // a goal reached for the first time
  | { type: 'hit'; tree: SimTree; felled: boolean }
  | { type: 'felled'; tree: SimTree }
  | { type: 'regrow'; tree: SimTree }
  | { type: 'worked'; kind: WorkerKind; coins: number }
  | { type: 'lumberjackGoes'; tree: SimTree }
  | { type: 'lumberjackChops' }
  | { type: 'noLog' }
  | { type: 'sawed'; planks: number }
  | { type: 'started' }                     // a product is on the workbench
  | { type: 'hammered'; done: boolean }
  | { type: 'sold'; from: { x: number; y: number }; coins: number; all: boolean }
  | { type: 'bought' }
  | { type: 'refused'; what: Refused };

export interface MillOptions {
  emit: (e: MillEvent) => void;
  save?: MillSave;
  persist?: () => void;
  /** Take coins for a purchase: false, and nothing taken, without enough. */
  pay?: (price: number) => boolean;
}

/** The hired workers and the equipment: what changes how the street looks. */
export const lookOf = (s: MillSave): string => `${Object.values(s.workers).join('')}${Object.values(s.gear).join('')}`;

export class MillSim {
  readonly s: MillSave;
  readonly bench = newBench();
  readonly job = newJob();
  /** The building the player is inside, or null while on the street. */
  tab: Place | null = null;
  /** A product was just finished and is being shown off: the bench takes no taps. */
  finishing = false;
  readonly player = { x: START.x, y: START.y };
  facingLeft = false;
  walking = false;
  axeAngle = 0;
  readonly trees: SimTree[] = treeSpots().map((p) => ({ x: p.x, y: p.y, wood: newTree(), standing: true, cool: 0 }));

  private readonly clocks = newClocks();
  private readonly time = clock();
  private lumberjack?: Timer;
  private goalsSeen: boolean[];
  private look: string;
  private readonly emit: (e: MillEvent) => void;
  private readonly persist: () => void;
  private readonly pay: (price: number) => boolean;

  constructor({ emit, save = millSave, persist = saveMill, pay = spend }: MillOptions) {
    this.emit = emit;
    this.s = save;
    this.persist = persist;
    this.pay = pay;
    this.goalsSeen = goalsReached(save);
    this.look = lookOf(save);
  }

  // ---------- going in and out, and leaving ----------

  private enter(place: Place): void {
    this.tab = place;
    this.finishing = false;
    this.walking = false;
    this.emit({ type: 'enter', place });
  }

  private exit(): void {
    closeBench(this.s, this.bench);
    cancelJob(this.s, this.job);
    const p = exitPoint(this.tab!);
    this.tab = null;
    this.finishing = false;
    this.player.x = p.x; this.player.y = p.y;
    this.emit({ type: 'exit' });
    this.sync();
  }

  /** ◀: inside a building it steps back out onto the street (true); on the street it is the way out of the mill. */
  back(): boolean {
    if (!this.tab) return false;
    this.exit();
    return true;
  }

  /** Leaving the mill: the log on the bench and a half-made product are put back, and it is saved. The stars to bank. */
  leave(): number {
    closeBench(this.s, this.bench);
    cancelJob(this.s, this.job);
    this.persist();
    return millStars(this.s);
  }

  /** Something changed in the stock or the money: redraw, save, and see whether a goal is reached. */
  private sync(): void {
    if (this.tab === 'work' && !this.job.id) this.finishing = false;
    const look = lookOf(this.s);
    if (look !== this.look) { this.look = look; this.lumberjack?.cancel(); }  // the workers are drawn anew
    this.persist();
    this.emit({ type: 'sync' });
    const now = goalsReached(this.s);
    const fresh = now.findIndex((v, i) => v && !this.goalsSeen[i]);
    this.goalsSeen = now;
    if (fresh >= 0) this.emit({ type: 'goal', goal: fresh });
  }

  // ---------- taps inside ----------

  /** Take the taps from a scene's input. */
  listen(input: Phaser.Input.InputPlugin): void {
    // a tap on a button (◀) is not one on the room behind it
    input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => { if (!over.length) this.tap(p.worldX, p.worldY); });
  }

  private tap(x: number, y: number): void {
    switch (this.tab) {
      case 'saw':
        if (inside(SAW_ZONE, x, y)) this.saw();
        break;
      case 'work': {
        if (this.job.id || this.finishing) {
          if (inside(HAMMER_ZONE, x, y)) this.hammer();
          break;
        }
        const p = PRODUCTS.find((_, i) => inside(workCard(i), x, y));
        if (p) this.pick(p.id);
        break;
      }
      case 'sell': {
        const i = PRODUCTS.findIndex((_, n) => inside(sellCard(n), x, y));
        if (i >= 0) this.sellOneOf(i);
        else if (inside(SELL_ALL, x, y)) this.sellEverything();
        break;
      }
      case 'shop': {
        const gear = (Object.keys(GEAR) as GearKind[]).find((_, i) => inside(gearRow(i), x, y));
        const worker = WORKERS.find((_, i) => inside(workerRow(i), x, y));
        if (gear) this.upgrade(gear);
        else if (worker) this.hire(worker.kind);
        break;
      }
    }
  }

  private saw(): void {
    if (!this.bench.on && !loadBench(this.s, this.bench)) { this.emit({ type: 'noLog' }); return; }
    this.emit({ type: 'sawed', planks: sawTap(this.s, this.bench) });
    this.sync();
  }

  private pick(id: ProductId): void {
    if (!startJob(this.s, this.job, id)) { this.emit({ type: 'refused', what: { kind: 'product', id } }); return; }
    this.sync();
    this.emit({ type: 'started' });
  }

  private hammer(): void {
    if (this.finishing || !this.job.id) return;
    const done = hammerTap(this.s, this.job);
    this.finishing = done;
    this.emit({ type: 'hammered', done });
    if (done) this.time.after(HAMMERED_MS, () => this.sync());
  }

  private sellOneOf(i: number): void {
    const coins = sellOne(this.s, PRODUCTS[i].id);
    if (!coins) return;
    earn(coins);
    this.emit({ type: 'sold', from: sellCard(i), coins, all: false });
    this.sync();
  }

  private sellEverything(): void {
    const coins = sellAll(this.s);
    if (!coins) return;
    earn(coins);
    this.emit({ type: 'sold', from: { x: W / 2, y: 1000 }, coins, all: true });
    this.sync();
  }

  private upgrade(id: GearKind): void {
    const cost = gearCost(this.s, id);
    if (cost === null) return;
    if (!this.pay(cost)) { this.emit({ type: 'refused', what: { kind: 'gear', id } }); return; }
    buyGear(this.s, id);
    this.emit({ type: 'bought' });
    this.sync();
  }

  private hire(id: WorkerKind): void {
    const cost = workerCost(this.s, id);
    if (cost === null) return;
    if (!this.pay(cost)) { this.emit({ type: 'refused', what: { kind: 'worker', id } }); return; }
    buyWorker(this.s, id);
    this.emit({ type: 'bought' });
    this.sync();
  }

  // ---------- the street ----------

  private walk(dt: number, v: { x: number; y: number }): void {
    this.walking = v.x * v.x + v.y * v.y > 0.01;
    if (!this.walking) return;
    const p = this.player;
    // Slide along the edges: try each axis on its own.
    const nx = p.x + v.x * SPEED * dt;
    if (!isBlocked(nx, p.y)) p.x = nx;
    const ny = p.y + v.y * SPEED * dt;
    if (!isBlocked(p.x, ny)) p.y = ny;
    if (Math.abs(v.x) > 0.1) this.facingLeft = v.x < 0;
  }

  /** The axe goes round you; every tree it touches takes a hit (a tree can be hit again after a moment). */
  private spin(dt: number): void {
    const st = axeStats(this.s.gear.axe);
    this.axeAngle += st.spin * dt;
    const pts = bladePoints(this.player.x, this.player.y - CHEST, this.axeAngle, st.reach);
    for (const tree of this.trees) {
      tree.cool -= dt;
      if (tree.standing && tree.cool <= 0 && touches(pts, tree.x, tree.y - 110, TREE_HIT_RADIUS)) this.hit(tree);
    }
  }

  private hit(tree: SimTree): void {
    tree.cool = HIT_COOLDOWN;
    const felled = chopHit(this.s, tree.wood);
    this.emit({ type: 'hit', tree, felled });
    if (felled) { this.fell(tree); this.sync(); }
  }

  /** A tree falls and grows back after a while; its log is already counted. */
  private fell(tree: SimTree): void {
    if (!tree.standing) return;
    tree.standing = false;
    this.emit({ type: 'felled', tree });
    this.time.after(FALL_MS + REGROW * 1000, () => {
      this.emit({ type: 'regrow', tree });
      this.time.after(GROW_MS, () => { tree.standing = true; });
    });
  }

  /** The lumberjack walks to the nearest standing tree and fells it (his log is already counted). */
  private lumberjackWorks(): void {
    const far = (t: SimTree): number => Math.hypot(t.x - LUMBERJACK.x, t.y - LUMBERJACK.y);
    const tree = this.trees.filter((t) => t.standing).sort((a, b) => far(a) - far(b))[0];
    if (!tree) return;
    this.emit({ type: 'lumberjackGoes', tree });
    this.lumberjack = this.time.after(LUMBERJACK_WALK_MS, () => {
      this.emit({ type: 'lumberjackChops' });
      this.fell(tree);
    });
  }

  // ---------- loop ----------

  /** Move everything on by `delta` ms; `stick` is where the walking stick is pushed. */
  update(delta: number, stick: { x: number; y: number } = { x: 0, y: 0 }): void {
    const dt = Math.min(delta, 50) / 1000;
    this.time.update(delta);
    const r = workersTick(this.s, this.clocks, dt);
    if (r.done.length > 0) {
      if (r.coins > 0) earn(r.coins);
      for (const kind of r.done) {
        this.emit({ type: 'worked', kind, coins: kind === 'seller' ? r.coins : 0 });
        if (kind === 'lumberjack') this.lumberjackWorks();
      }
      this.sync();
    }
    if (this.tab) return;
    this.walk(dt, stick);
    this.spin(dt);
    const door = doorAt(this.player.x, this.player.y);
    if (door) this.enter(door);
  }
}
