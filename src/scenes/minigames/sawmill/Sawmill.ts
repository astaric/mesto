import Phaser from 'phaser';
import { H, W, BLEED } from '../../../core/layout';
import { Joystick } from '../../../core/Joystick';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { coinCounter, hudTitle, outlined, pay, type CoinCounter, band, HUD as HUD_PLACE } from '../../../core/ui';
import { t, type Key } from '../../../i18n';
import type { Box } from '../../../core/box';
import { AXES, GEAR, PRODUCTS, SAWS, TOOLS, TREE_HP, WORKERS, WORKER_LEVELS, productOf, type GearKind, type WorkerKind } from './millData';
import { gearCost, goalsReached, millStars, workNeeded, workerCost } from './millLogic';
import { CHEST, FALL_MS, GROW_MS, LUMBERJACK, MillSim, lookOf, type MillEvent, type Refused, type SimTree } from './millSim';
import { SELL_ALL, gearRow, sellCard, workCard, workerRow } from './millLayout';
import { BASE, BUILDINGS, FOREST_X1, START, WORLD_W, axeStats, type Place } from './millWorld';

const TAB_KEY: Record<Place, Key> = { saw: 'mill.tab.saw', work: 'mill.tab.work', sell: 'mill.tab.sell', shop: 'mill.tab.shop' };
const GOAL_KEY: readonly Key[] = ['mill.goal.sell', 'mill.goal.hire', 'mill.goal.make'];
const COLORS: Record<Place, { wall: number; roof: number }> = {
  saw: { wall: 0xf6d8a8, roof: 0xc0623a }, work: { wall: 0xdff0c8, roof: 0x4fa06a },
  sell: { wall: 0xffe0e0, roof: 0xe8453c }, shop: { wall: 0xdfd3ff, roof: 0x7a6bd6 },
};

// Depths: the world sorts by its ground y (0..1540); the inside of a building covers it; the HUD is on top of both.
const INTERIOR = 3000, PANEL = 3010, HUD = 5000;
const STOCK_Y = 250;
const LOG_ICON = { x: W / 2 - 330, y: STOCK_Y };
const PLANK_ICON = { x: W / 2 + 110, y: STOCK_Y };
const GREEN = 0x2f9e5b;
const WALL_H = 380, ROOF_H = 100;
const AXE_TILT = 0.907; // the axe picture's blade points up and to the right; this turns it to the spin angle
const TREE_SCALE = 0.55;

interface TreeView { img: Phaser.GameObjects.Image; bar: Phaser.GameObjects.Rectangle }
interface TownWorker { img: Phaser.GameObjects.Image; badge: Phaser.GameObjects.Image }

/** The sawmill as a little town: the forest on the left, the shop at the right end, the sawing house, the workshop and the market
 *  between them. You walk with the stick and an axe spins around you, chopping every tree it touches; walking into a door takes
 *  you inside to saw, make things, sell or shop. Money buys better axes, saws and tools and hires workers, who do the same jobs
 *  by themselves while the mill is open. The mill itself is in millSim.ts; this scene draws it and gives it the taps and
 *  the stick. */
export class Sawmill extends StageScene {
  private sim!: MillSim;
  private panel!: Phaser.GameObjects.Container;
  private interior: Phaser.GameObjects.GameObject[] = [];
  private title!: Phaser.GameObjects.Text;
  private wallet!: CoinCounter;
  private logLabel!: Phaser.GameObjects.Text;
  private plankLabel!: Phaser.GameObjects.Text;
  private shown = { logs: 0, planks: 0 };
  private workerImgs: Partial<Record<WorkerKind, Phaser.GameObjects.Image>> = {};
  /** The cards of the open building, to shake one that cannot be had. */
  private cards = new Map<string, Phaser.GameObjects.Rectangle>();
  // the street
  private joy!: Joystick;
  private player!: Phaser.GameObjects.Container;
  private body!: Phaser.GameObjects.Image;
  private axe!: Phaser.GameObjects.Image;
  private axeTier = -1;
  private trees = new Map<SimTree, TreeView>();
  private signIcons: Partial<Record<Place, Phaser.GameObjects.Image>> = {};
  private townWorkers: Partial<Record<WorkerKind, TownWorker>> = {};
  private townSig = '';
  private lastChop = 0;
  // inside the sawing house and the workshop
  private benchLog?: Phaser.GameObjects.Image;
  private sawImg?: Phaser.GameObjects.Image;
  private sawHint?: Phaser.GameObjects.Text;
  private overlay?: { box: Phaser.GameObjects.Container; ghost: Phaser.GameObjects.Image; hammer: Phaser.GameObjects.Image; bar: Phaser.GameObjects.Rectangle };

  constructor() { super('Sawmill'); }

  private get s(): MillSim['s'] { return this.sim.s; }

  create(): void {
    this.sim = new MillSim({ emit: (e) => this.on(e), pay: (price) => pay(this, this.wallet, price) });
    this.shown = { logs: this.s.logs, planks: this.s.planks };

    this.backdrop(0xbfe9ff);
    this.followWorld(0, 0, WORLD_W, H);
    this.drawWorld();
    this.buildTrees();
    this.buildBuildings();
    this.buildPlayer();
    this.buildTownWorkers();

    this.title = hudTitle(this, t('mill.hint.town'), { fade: true }).setDepth(HUD);
    this.wallet = coinCounter(this);
    this.wallet.icon.setDepth(HUD); this.wallet.label.setDepth(HUD);
    this.buildStock();
    // the inside of a building is in the world, in the design area, which `centreCamera` shows
    this.buildInterior();
    this.panel = this.add.container(0, 0).setDepth(PANEL);
    this.joy = new Joystick(this, { r: 140, x: 300, y: 1250, zone: { maxX: 640, minY: 900 }, depth: HUD });

    this.hud.pin(this.title, W / 2, HUD_PLACE.titleY);
    this.sim.listen(this.input);
    this.onView(() => { if (this.sim.tab) this.centreInside(); });
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.centerOn(START.x, START.y);
    this.events.once('shutdown', () => this.leave());
  }

  update(_time: number, delta: number): void {
    this.sim.update(delta, this.joy.read());
    if (!this.sim.tab) this.drawPlayer();
  }

  /** Leaving (◀ or any other way out): the sim puts things back and saves, the stars are banked. */
  private leave(): void { this.bank(this.sim.leave()); }

  /** ◀ inside a building steps back out onto the street; on the street it leaves the mill. */
  protected onBack(): void {
    if (this.sim.back()) return;
    this.leave();
    super.onBack();
  }

  // ---------- what happens in the mill ----------

  private on(e: MillEvent): void {
    switch (e.type) {
      case 'enter': this.showInside(e.place); break;
      case 'exit': this.showStreet(); break;
      case 'sync': this.redraw(); break;
      case 'goal': this.showGoal(e.goal); break;
      case 'hit': this.showHit(e.tree, e.felled); break;
      case 'felled': this.showFall(e.tree); break;
      case 'regrow': this.showRegrowth(e.tree); break;
      case 'worked':
        if (e.coins > 0) this.wallet.refresh();
        this.workerDone(e.kind);
        break;
      case 'lumberjackGoes': this.lumberjackWalks(e.tree); break;
      case 'lumberjackChops': sfx.chop(); this.lumberjackReturns(); break;
      case 'noLog':
        sfx.burp();
        if (this.sawHint) this.shake(this.sawHint);
        break;
      case 'sawed': this.showSawing(e.planks); break;
      case 'started': sfx.pop(); this.openOverlay(); break;
      case 'hammered': this.showHammering(e.done); break;
      case 'sold':
        this.wallet.refresh(); sfx.coin();
        if (e.all) for (let i = 0; i < 5; i++) this.fly('coin', this.hud.fromWorld(e.from.x, e.from.y), this.wallet.icon, 0.5, i * 70);
        else this.fly('coin', this.hud.fromWorld(e.from.x, e.from.y), this.wallet.icon, 0.5);
        break;
      case 'bought': sfx.coin(); sfx.chest(); break;
      case 'refused': this.showRefusal(e.what); break;
    }
  }

  private showRefusal({ kind, id }: Refused): void {
    if (kind === 'product') sfx.burp();   // `pay()` has burped for the shop
    const card = this.cards.get(id);
    if (card) this.shake(card);
  }

  // ---------- the street ----------

  private drawWorld(): void {
    this.add.rectangle(0, -BLEED, WORLD_W, BASE + BLEED, 0xbfe9ff).setOrigin(0).setDepth(-10);
    for (let i = 0; i < 7; i++) this.add.image(260 + i * 560, 150 + (i % 3) * 80, 'cloud').setScale(0.7).setAlpha(0.9).setDepth(-9);
    this.add.rectangle(0, BASE, WORLD_W, H - BASE + BLEED, 0x7fd69a).setOrigin(0).setDepth(-9);
    this.add.rectangle(0, BASE, FOREST_X1, H - BASE + BLEED, 0x62b87a).setOrigin(0).setDepth(-8);
    this.add.rectangle(FOREST_X1, BASE, WORLD_W - FOREST_X1, H - BASE + BLEED, 0xe2c88c).setOrigin(0).setDepth(-8);
    this.add.rectangle(FOREST_X1 - 10, BASE, 20, H - BASE + BLEED, 0xc9a56b).setOrigin(0).setDepth(-7);
    for (let x = 40; x < FOREST_X1; x += 130) this.add.image(x, BASE + 15, 'forest-pine').setOrigin(0.5, 1).setScale(0.62).setDepth(BASE + 15);
  }

  private buildTrees(): void {
    for (const tree of this.sim.trees) {
      const img = this.add.image(tree.x, tree.y, 'tree').setOrigin(0.5, 1).setScale(TREE_SCALE).setDepth(tree.y);
      const bar = this.add.rectangle(tree.x - 45, tree.y - 360, 90, 14, 0xe8453c).setOrigin(0, 0.5).setStrokeStyle(4, INK).setDepth(tree.y + 1).setVisible(false);
      this.trees.set(tree, { img, bar });
    }
  }

  private signTexture(id: Place): string {
    return id === 'saw' ? SAWS[this.s.gear.saw].tex : id === 'work' ? TOOLS[this.s.gear.tools].tex : id === 'sell' ? 'coin' : 'star';
  }

  /** The four buildings: a front wall, a roof, a door and a sign with the picture and name. */
  private buildBuildings(): void {
    for (const b of BUILDINGS) {
      const col = COLORS[b.id], hw = b.w / 2;
      const c = this.add.container(b.x, BASE).setDepth(BASE);
      const g = this.add.graphics();
      g.lineStyle(8, INK);
      g.fillStyle(col.wall).fillRect(-hw, -WALL_H, b.w, WALL_H).strokeRect(-hw, -WALL_H, b.w, WALL_H);
      const roof = [new Phaser.Math.Vector2(-hw - 20, -WALL_H), new Phaser.Math.Vector2(hw + 20, -WALL_H), new Phaser.Math.Vector2(hw - 40, -WALL_H - ROOF_H), new Phaser.Math.Vector2(-hw + 40, -WALL_H - ROOF_H)];
      g.fillStyle(col.roof).fillPoints(roof, true).strokePoints(roof, true);
      for (const cx of [-hw + 70, hw - 70]) {
        g.fillStyle(0xbfe8ff).fillRect(cx - 40, -170, 80, 80).lineStyle(6, INK).strokeRect(cx - 40, -170, 80, 80);
        g.lineBetween(cx, -170, cx, -90).lineBetween(cx - 40, -130, cx + 40, -130);
      }
      g.fillStyle(0xa0693a).fillRoundedRect(-55, -210, 110, 210, { tl: 40, tr: 40, bl: 0, br: 0 });
      g.lineStyle(8, INK).strokeRoundedRect(-55, -210, 110, 210, { tl: 40, tr: 40, bl: 0, br: 0 });
      g.fillStyle(0xffd23f).fillCircle(30, -105, 8);
      const sw = b.w - 60, cy = -300;
      const sign = this.add.graphics();
      sign.fillStyle(0xffffff).fillRoundedRect(-sw / 2, cy - 44, sw, 88, 24).lineStyle(8, INK).strokeRoundedRect(-sw / 2, cy - 44, sw, 88, 24);
      const icon = this.add.image(-sw / 2 + 55, cy, this.signTexture(b.id));
      icon.setScale(66 / Math.max(icon.width, icon.height));
      const label = text(this, 28, cy, t(TAB_KEY[b.id]), 46);
      label.setScale(Math.min(1, (sw - 130) / label.width));
      c.add([g, sign, icon, label]);
      this.signIcons[b.id] = icon;
    }
  }

  private paintSigns(): void {
    for (const b of BUILDINGS) {
      const icon = this.signIcons[b.id];
      if (!icon) continue;
      icon.setTexture(this.signTexture(b.id));
      icon.setScale(66 / Math.max(icon.width, icon.height));
    }
  }

  private buildPlayer(): void {
    const shadow = this.add.ellipse(0, 0, 110, 36, 0x000000, 0.22);
    this.body = this.add.image(0, 0, 'person').setOrigin(0.5, 1).setScale(0.5);
    this.player = this.add.container(START.x, START.y, [shadow, this.body]).setDepth(START.y);
    this.axe = this.add.image(START.x, START.y - CHEST, AXES[0].tex).setOrigin(0.26, 0.86);
    this.updateAxe();
  }

  /** The axe on you is the one you own: bigger and faster with every tier. */
  private updateAxe(): void {
    if (this.axeTier === this.s.gear.axe) return;
    this.axeTier = this.s.gear.axe;
    this.axe.setTexture(AXES[this.axeTier].tex).setScale(axeStats(this.axeTier).scale);
  }

  /** You on the street, and the axe going round. */
  private drawPlayer(): void {
    const { player, walking, facingLeft, axeAngle } = this.sim;
    this.player.setPosition(player.x, player.y).setDepth(player.y);
    this.body.setFlipX(facingLeft).setAngle(walking ? Math.sin(this.time.now / 70) * 4 : 0);
    this.updateAxe();
    this.axe.setPosition(player.x, player.y - CHEST).setRotation(axeAngle + AXE_TILT).setDepth(player.y + 1);
  }

  private showHit(tree: SimTree, felled: boolean): void {
    const { img, bar } = this.trees.get(tree)!;
    if (this.time.now - this.lastChop > 90) { sfx.chop(); this.lastChop = this.time.now; }
    this.tweens.add({ targets: img, angle: 2.5, duration: 40, yoyo: true, repeat: 1, onComplete: () => img.setAngle(0) });
    for (let i = 0; i < 3; i++) {
      const chip = this.add.rectangle(tree.x, tree.y - 110, 18, 10, 0xe6b873).setStrokeStyle(3, INK).setDepth(tree.y + 2);
      this.tweens.add({ targets: chip, x: tree.x + Phaser.Math.Between(-140, 140), y: tree.y - 110 + Phaser.Math.Between(-120, 60), angle: Phaser.Math.Between(-180, 180), alpha: 0, duration: 450, onComplete: () => chip.destroy() });
    }
    bar.setVisible(!felled).setScale(Math.max(0, tree.wood.hp) / TREE_HP, 1);
  }

  /** A tree topples, and its log flies to the stock bar. */
  private showFall(tree: SimTree): void {
    const { img, bar } = this.trees.get(tree)!;
    bar.setVisible(false);
    sfx.crack();
    if (!this.sim.tab) this.fly('log', this.hud.fromWorld(tree.x, tree.y - 120), this.stockAt(LOG_ICON), 0.5, 250);
    this.tweens.add({ targets: img, angle: -80, alpha: 0, duration: FALL_MS, ease: 'Quad.in' });
  }

  private showRegrowth(tree: SimTree): void {
    const { img } = this.trees.get(tree)!;
    img.setAngle(0).setScale(0.1);
    this.tweens.add({ targets: img, alpha: 1, scale: TREE_SCALE, duration: GROW_MS, ease: 'Back.out' });
  }

  /** Where an icon of the stock bar is, which hangs at the top middle of the HUD. */
  private stockAt(icon: { x: number; y: number }): { x: number; y: number } { return { x: icon.x, y: icon.y + this.safeRect.y }; }

  /** The hired workers standing outside: the lumberjack in the forest, the others by their workplace. Rebuilt when something changes. */
  private buildTownWorkers(): void {
    this.townSig = lookOf(this.s);
    for (const w of Object.values(this.townWorkers)) { this.tweens.killTweensOf([w.img, w.badge]); w.img.destroy(); w.badge.destroy(); }
    this.townWorkers = {};
    const at: Record<WorkerKind, { x: number; y: number }> = {
      lumberjack: LUMBERJACK,
      sawyer: { x: BUILDINGS[0].x - 150, y: BASE + 120 },
      carpenter: { x: BUILDINGS[1].x - 150, y: BASE + 120 },
      seller: { x: BUILDINGS[2].x - 150, y: BASE + 120 },
    };
    for (const wd of WORKERS) {
      if (this.s.workers[wd.kind] === 0) continue;
      const p = at[wd.kind];
      const img = this.add.image(p.x, p.y, 'worker').setOrigin(0.5, 1).setScale(0.36).setDepth(p.y);
      const badge = this.add.image(p.x, p.y - img.displayHeight - 30, this.badgeTexture(wd.kind)).setDepth(p.y);
      this.fit(badge, 80);
      this.tweens.add({ targets: [img, badge], angle: 3, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.townWorkers[wd.kind] = { img, badge };
    }
  }

  private badgeTexture(kind: WorkerKind): string {
    return kind === 'lumberjack' ? AXES[this.s.gear.axe].tex : kind === 'sawyer' ? SAWS[this.s.gear.saw].tex : kind === 'carpenter' ? TOOLS[this.s.gear.tools].tex : 'coin';
  }

  // ---------- going in and out ----------

  private buildInterior(): void {
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.interior.push(o); return o; };
    add(band(this, 0, H, 0xf1e0c0).setDepth(INTERIOR));
    for (let x = 60 - 12 * 170; x < W + BLEED; x += 170) add(this.add.rectangle(x, 300, 10, 990, 0xe4cfa6, 0.6).setOrigin(0).setDepth(INTERIOR));
    add(band(this, 1290, 250, 0xb98b57).setDepth(INTERIOR));
    add(band(this, 1290, 14, 0x8b5a2b).setDepth(INTERIOR));
    for (const o of this.interior) (o as Phaser.GameObjects.Rectangle).setVisible(false);
  }

  private showInside(id: Place): void {
    sfx.whoosh();
    this.joy.setEnabled(false);
    // the taps inside are in the design area, which an unscrolled camera shows
    this.cameras.main.stopFollow().removeBounds();
    this.centreInside();
    this.title.setText(t(TAB_KEY[id])).setAlpha(1);
    for (const o of this.interior) (o as Phaser.GameObjects.Rectangle).setVisible(true);
    this.showTab();
  }

  private showStreet(): void {
    this.clearPanel();
    for (const o of this.interior) (o as Phaser.GameObjects.Rectangle).setVisible(false);
    const p = this.sim.player;
    this.player.setPosition(p.x, p.y);
    this.boundWorld(0, 0, WORLD_W, H);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.centerOn(p.x, p.y);
    this.joy.setEnabled(true);
    this.title.setText(t('mill.hint.town')).setAlpha(0.45);
    this.paintSigns();
  }

  /** Inside a building the camera stands still with the design area in the middle of the screen. */
  private centreInside(): void {
    this.cameras.main.removeBounds();
    this.centreCamera();
  }

  private showTab(): void {
    this.clearPanel();
    switch (this.sim.tab) {
      case 'saw': this.buildSaw(); break;
      case 'work': this.buildWork(); break;
      case 'sell': this.buildSell(); break;
      case 'shop': this.buildShop(); break;
    }
  }

  private clearPanel(): void {
    for (const o of this.panel.list) this.tweens.killTweensOf(o);
    this.panel.removeAll(true);
    this.workerImgs = {};
    this.cards.clear();
    this.benchLog = this.sawImg = this.sawHint = undefined;
    this.overlay = undefined;
  }

  // ---------- the stock bar ----------

  private buildStock(): void {
    this.hud.pin(this.add.rectangle(W / 2, STOCK_Y, 1000, 120, 0xffffff, 0.75).setStrokeStyle(8, INK).setDepth(HUD), W / 2, STOCK_Y);
    this.hud.pin(this.add.image(LOG_ICON.x, LOG_ICON.y, 'log').setScale(0.42).setDepth(HUD + 1), LOG_ICON.x, LOG_ICON.y);
    this.hud.pin(this.add.image(PLANK_ICON.x, PLANK_ICON.y, 'plank').setScale(0.4).setDepth(HUD + 1), PLANK_ICON.x, PLANK_ICON.y);
    this.logLabel = this.hud.pin(text(this, LOG_ICON.x + 200, STOCK_Y, String(this.s.logs), 76).setDepth(HUD + 1), LOG_ICON.x + 200, STOCK_Y);
    this.plankLabel = this.hud.pin(text(this, PLANK_ICON.x + 230, STOCK_Y, String(this.s.planks), 76).setDepth(HUD + 1), PLANK_ICON.x + 230, STOCK_Y);
  }

  /** Something changed in the stock or the money: update the numbers, the open building and the workers outside. */
  private redraw(): void {
    const { logs, planks } = this.s;
    if (logs !== this.shown.logs) { if (logs > this.shown.logs) this.pulse(this.logLabel); this.shown.logs = logs; }
    if (planks !== this.shown.planks) { if (planks > this.shown.planks) this.pulse(this.plankLabel); this.shown.planks = planks; }
    this.logLabel.setText(String(logs));
    this.plankLabel.setText(String(planks));
    const { tab, job } = this.sim;
    if (tab === 'work' && !job.id) this.showTab();
    else if (tab === 'sell' || tab === 'shop') this.showTab();
    else if (tab === 'saw') this.updateSaw();
    if (lookOf(this.s) !== this.townSig) this.buildTownWorkers();
  }

  private pulse(o: Phaser.GameObjects.Text): void {
    this.tweens.add({ targets: o, scale: 1.3, duration: 90, yoyo: true });
  }

  /** A goal reached for the first time: a star and its name pop up, and it is banked at once. */
  private showGoal(goal: number): void {
    this.bank(millStars(this.s));
    sfx.ding();
    const star = this.hud.add(this.add.image(W / 2, 560, 'star').setDepth(7000).setScale(0));
    const label = this.hud.add(outlined(text(this, W / 2, 720, t(GOAL_KEY[goal]), 72).setDepth(7000)).setScale(0));
    this.tweens.add({ targets: [star, label], scale: 1, duration: 350, ease: 'Back.out' });
    this.tweens.add({ targets: [star, label], alpha: 0, delay: 1700, duration: 500, onComplete: () => { star.destroy(); label.destroy(); } });
  }

  // ---------- small helpers ----------

  private put<T extends Phaser.GameObjects.GameObject>(o: T): T { this.panel.add(o); return o; }

  /** A coin and an amount side by side, centred on (x, y) however many digits it has (the shared `priceTag` is made for bigger sizes). */
  private price(x: number, y: number, amount: number, size: number): Phaser.GameObjects.Container {
    const label = text(this, 0, 0, String(amount), size);
    const coin = this.add.image(0, 0, 'coin').setScale(size / 120);
    const gap = 8, total = coin.displayWidth + gap + label.width;
    coin.setX(-total / 2 + coin.displayWidth / 2);
    label.setX(total / 2 - label.width / 2);
    return this.put(this.add.container(x, y, [coin, label]));
  }

  private fit(img: Phaser.GameObjects.Image, size: number): Phaser.GameObjects.Image {
    return img.setScale(size / Math.max(img.width, img.height));
  }

  /** A picture flies across the screen (a log to the stock bar, a coin to the wallet); both ends are HUD positions. */
  private fly(tex: string, from: { x: number; y: number }, to: { x: number; y: number }, scale: number, delay = 0, onDone?: () => void): void {
    const img = this.hud.add(this.add.image(from.x, from.y, tex).setScale(scale).setDepth(HUD + 100).setVisible(delay === 0));
    this.tweens.add({
      targets: img, x: to.x, y: to.y, scale: scale * 0.6, delay, duration: 480, ease: 'Quad.in',
      onStart: () => img.setVisible(true), onComplete: () => { img.destroy(); onDone?.(); },
    });
  }

  private card(box: Box, color: number, alpha: number): Phaser.GameObjects.Rectangle {
    return this.put(this.add.rectangle(box.x, box.y, box.w, box.h, color, alpha));
  }

  private shake(o: Phaser.GameObjects.GameObject & { x: number }): void {
    this.tweens.add({ targets: o, x: o.x + 14, duration: 55, yoyo: true, repeat: 3 });
  }

  /** The worker in a panel, with the badge of what they work with above their head. */
  private worker(kind: WorkerKind, x: number, y: number, scale = 0.42): void {
    if (this.s.workers[kind] === 0) return;
    const img = this.put(this.add.image(x, y, 'worker').setOrigin(0.5, 1).setScale(scale));
    const badge = this.put(this.add.image(x, y - img.displayHeight - 40, this.badgeTexture(kind)));
    this.fit(badge, 90);
    this.tweens.add({ targets: [img, badge], y: '-=10', duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.workerImgs[kind] = img;
  }

  /** A worker finished a job: a hop, and the thing they made shows up. The lumberjack really fells a tree in the forest. */
  private workerDone(kind: WorkerKind): void {
    const outside = this.townWorkers[kind];
    if (outside) this.tweens.add({ targets: outside.img, scaleY: outside.img.scaleY * 1.12, duration: 110, yoyo: true });
    const inside = this.workerImgs[kind];
    if (inside?.active) this.tweens.add({ targets: inside, scaleY: inside.scaleY * 1.12, duration: 110, yoyo: true });
    if (kind === 'sawyer' && this.sim.tab === 'saw') for (let i = 0; i < 4; i++) this.fly('plank', { x: W / 2 - 300, y: 900 }, PLANK_ICON, 0.3, i * 90);
    if (kind === 'seller') {
      sfx.coin();
      if (this.sim.tab !== 'sell') this.fly('coin', outside ? this.hud.fromWorld(outside.img.x, outside.img.y - 120) : this.hud.fromWorld(W / 2, 700), this.wallet.icon, 0.5);
    }
  }

  private lumberjackWalks(tree: SimTree): void {
    const me = this.townWorkers.lumberjack;
    if (!me) return;
    this.tweens.add({ targets: me.img, x: tree.x + 110, y: tree.y + 4, duration: 600, onUpdate: () => this.followBadge(me) });
  }

  private lumberjackReturns(): void {
    const me = this.townWorkers.lumberjack;
    if (!me) return;
    this.tweens.add({ targets: me.img, x: LUMBERJACK.x, y: LUMBERJACK.y, delay: 500, duration: 700, onUpdate: () => this.followBadge(me) });
  }

  private followBadge({ img, badge }: TownWorker): void {
    img.setDepth(img.y);
    badge.setPosition(img.x, img.y - img.displayHeight - 30).setDepth(img.y);
  }

  // ---------- saw ----------

  private buildSaw(): void {
    this.put(this.add.rectangle(380, 1010, 1290, 50, 0xc99358).setOrigin(0).setStrokeStyle(8, INK));
    this.put(this.add.rectangle(430, 1060, 40, 200, 0xa0693a).setOrigin(0).setStrokeStyle(8, INK));
    this.put(this.add.rectangle(1580, 1060, 40, 200, 0xa0693a).setOrigin(0).setStrokeStyle(8, INK));
    this.benchLog = this.put(this.add.image(W / 2 - 360, 1010, 'log').setOrigin(0, 1).setScale(1.9, 1.9));
    this.sawImg = this.put(this.add.image(W / 2 + 180, 700, SAWS[this.s.gear.saw].tex).setScale(1.3));
    this.sawHint = this.put(text(this, W / 2, 400, '', 64));
    this.worker('sawyer', W / 2 - 700, 1200);
    this.updateSaw();
  }

  /** The log on the bench shrinks as planks come off it; the hint says what to do next. */
  private updateSaw(): void {
    const { on, cuts } = this.sim.bench;
    const left = on ? (4 - cuts) / 4 : 0;
    this.benchLog?.setVisible(on).setScale(1.9 * Math.max(left, 0.05), 1.9);
    this.sawHint?.setText(!on && this.s.logs < 1 ? t('mill.hint.nolog') : t('mill.hint.saw'));
  }

  private showSawing(planks: number): void {
    sfx.saw();
    if (this.sawImg) this.tweens.add({ targets: this.sawImg, y: 790, duration: 110, yoyo: true });
    const from = { x: W / 2 - 360 + 190, y: 900 };
    for (let i = 0; i < planks; i++) this.fly('plank', this.hud.fromWorld(from.x, from.y), this.stockAt(PLANK_ICON), 0.32, i * 90);
  }

  // ---------- workshop ----------

  private buildWork(): void {
    this.put(text(this, W / 2, 365, t('mill.hint.work'), 52));
    PRODUCTS.forEach((p, i) => {
      const box = workCard(i), { x, y } = box;
      const can = this.s.planks >= p.planks;
      const picked = this.s.pick === p.id && this.s.workers.carpenter > 0;
      const bg = this.card(box, picked ? 0xc9f2b4 : 0xffffff, 0.92).setStrokeStyle(picked ? 14 : 8, picked ? GREEN : INK);
      this.cards.set(p.id, bg);
      const img = this.put(this.fit(this.add.image(x, y - 78, p.tex), 170));
      this.put(text(this, x, y + 32, t(p.name), 38).setWordWrapWidth(box.w - 30));
      this.put(this.add.image(x - 50, y + 88, 'plank').setScale(0.2));
      this.put(text(this, x + 50, y + 88, `×${p.planks}`, 48));
      this.price(x, y + 138, p.price, 48);
      if (!can) { img.setAlpha(0.45); bg.setAlpha(0.6); }
    });
    this.worker('carpenter', 130, 1290, 0.3);
    if (this.sim.job.id) this.openOverlay();
  }

  /** The bench: the product appears (faintly) and every hammer tap makes it more real. */
  private openOverlay(): void {
    const id = this.sim.job.id;
    if (!id) return;
    const p = productOf(id);
    const box = this.put(this.add.container(0, 0));
    box.add(band(this, 330, 960, 0xf1e0c0));
    box.add(this.add.rectangle(W / 2, 900, 800, 60, 0xc99358).setStrokeStyle(8, INK));
    box.add(text(this, W / 2, 400, t('mill.hint.hammer'), 64));
    const ghost = this.fit(this.add.image(W / 2, 650, p.tex), 420);
    const hammer = this.add.image(W / 2 + 380, 900, TOOLS[this.s.gear.tools].tex).setOrigin(0.3, 0.86).setScale(1.2);
    box.add(this.add.rectangle(W / 2, 1010, 600, 40, 0xffffff, 0.8).setStrokeStyle(6, INK));
    const bar = this.add.rectangle(W / 2 - 294, 1010, 588, 28, GREEN).setOrigin(0, 0.5).setScale(0, 1);
    box.add([ghost, hammer, bar]);
    this.overlay = { box, ghost, hammer, bar };
    this.paintOverlay();
  }

  private paintOverlay(): void {
    const o = this.overlay;
    const { id, taps } = this.sim.job;
    if (!o || !id) return;
    const f = taps / workNeeded(this.s, id);
    o.ghost.setAlpha(0.25 + 0.75 * f);
    o.bar.setScale(f, 1);
  }

  private showHammering(done: boolean): void {
    const o = this.overlay;
    if (!o) return;
    sfx.bang();
    this.tweens.add({ targets: o.hammer, angle: -60, duration: 80, yoyo: true });
    this.tweens.add({ targets: o.ghost, scale: o.ghost.scale * 1.06, duration: 60, yoyo: true });
    if (!done) { this.paintOverlay(); return; }
    o.ghost.setAlpha(1);
    o.bar.setScale(1, 1);
    sfx.chest();
    this.tweens.add({ targets: o.ghost, scale: o.ghost.scale * 1.25, duration: 220, yoyo: true, ease: 'Back.out' });
  }

  // ---------- sell ----------

  private buildSell(): void {
    const any = PRODUCTS.some((p) => this.s.goods[p.id] > 0);
    this.put(text(this, W / 2, any ? 380 : 700, any ? '' : t('mill.sell.empty'), 70));
    PRODUCTS.forEach((p, i) => {
      const n = this.s.goods[p.id];
      const box = sellCard(i), { x, y } = box;
      this.card(box, 0xffffff, n > 0 ? 0.92 : 0.45).setStrokeStyle(8, INK);
      this.put(this.fit(this.add.image(x, y - 50, p.tex), 170).setAlpha(n > 0 ? 1 : 0.4));
      this.put(text(this, x, y + 70, t(p.name), 36).setWordWrapWidth(box.w - 30));
      this.price(x, y + 125, p.price, 46);
      if (n > 0) {
        this.put(this.add.circle(x - 130, y - 130, 40, 0xffd23f).setStrokeStyle(7, INK));
        this.put(text(this, x - 130, y - 130, String(n), 46));
      }
    });
    if (any) {
      const total = PRODUCTS.reduce((sum, p) => sum + this.s.goods[p.id] * p.price, 0);
      this.card(SELL_ALL, 0x5dd39e, 1).setStrokeStyle(8, INK);
      this.put(text(this, W / 2 - 40, 1225, t('mill.sell.all'), 52));
      this.price(W / 2 + 200, 1225, total, 46);
    }
    this.worker('seller', 130, 1290, 0.3);
  }

  // ---------- shop ----------

  private buildShop(): void {
    const reached = goalsReached(this.s);
    GOAL_KEY.forEach((k, i) => this.put(text(this, 380 + i * 640, 365, `${reached[i] ? '⭐' : '☆'} ${t(k)}`, 40)));
    this.put(text(this, 520, 445, t('mill.shop.gear'), 56));
    this.put(text(this, 1530, 445, t('mill.shop.workers'), 56));
    (Object.keys(GEAR) as GearKind[]).forEach((kind, i) => this.gearRow(kind, gearRow(i)));
    WORKERS.forEach((w, i) => this.workerRow(w.kind, workerRow(i)));
  }

  private gearRow(kind: GearKind, box: Box): void {
    const { y } = box;
    const tiers = GEAR[kind], cur = this.s.gear[kind], next = tiers[cur + 1];
    const cost = gearCost(this.s, kind);
    this.cards.set(kind, this.card(box, 0xffffff, 0.92).setStrokeStyle(8, INK));
    this.put(this.fit(this.add.image(150, y - 10, tiers[cur].tex), 150));
    this.put(text(this, 150, y + 80, t(tiers[cur].name), 30).setWordWrapWidth(210));
    if (!next || cost === null) { this.put(text(this, 640, y, t('mill.max'), 64)); return; }
    this.put(text(this, 330, y, '➜', 70));
    this.put(this.fit(this.add.image(510, y - 10, next.tex), 150));
    this.put(text(this, 510, y + 80, t(next.name), 30).setWordWrapWidth(210));
    this.price(770, y, cost, 56);
  }

  private workerRow(kind: WorkerKind, box: Box): void {
    const { y } = box;
    const def = WORKERS.find((w) => w.kind === kind)!;
    const level = this.s.workers[kind], cost = workerCost(this.s, kind);
    this.cards.set(kind, this.card(box, 0xffffff, 0.92).setStrokeStyle(8, level > 0 ? def.tint : INK));
    const img = this.put(this.add.image(1130, y + 78, 'worker').setOrigin(0.5, 1).setScale(0.3));
    if (level === 0) img.setAlpha(0.45);
    this.put(text(this, 1360, y - 30, t(def.name), 44).setWordWrapWidth(300));
    for (let i = 0; i < WORKER_LEVELS; i++) {
      this.put(this.add.circle(1290 + i * 50, y + 38, 17, i < level ? def.tint : 0xffffff).setStrokeStyle(5, INK));
    }
    if (cost === null) { this.put(text(this, 1750, y, t('mill.max'), 52)); return; }
    this.price(1760, y, cost, 52);
  }
}
