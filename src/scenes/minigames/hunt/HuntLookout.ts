import Phaser from 'phaser';
import { W, H, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { Joystick } from '../../../core/Joystick';
import { huntSave } from './huntSave';
import { houndRunTexture, profile, type PetColor } from '../../../core/profile';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { tapButton, text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter, HUD } from '../../../core/ui';
import { t } from '../../../i18n';
import { CARRY_GOAL, SHOOT_GOAL } from './huntLogic';
import { BEHIND, DEER_K, FOOT, FRONT, HORIZON, PAD, TX, HuntSim, sc, type Carcass, type Deer, type HuntEvent } from './huntSim';
import { huntWeaponById } from './huntWeapons';

// The lookout hunt, always seen through the hunter's own eyes (first person: your rifle at the bottom of the screen, like
// the forest). In the lookout you shoot the deer wandering over the meadow (tap = shoot). Every deer stays where
// it fell: climb down, walk to one (the stick walks you freely over the meadow: sideways the view pans, forwards and
// back the things on the meadow come closer or drift away; the lookout stands in the field), carry it back to the lookout's ladder and climb up again. 60 deer shot and 10 carried is a win.
// The hunt itself is in huntSim.ts; this scene draws it and gives it the fingers and the stick.

const FEET = 0.96;                 // origin y of the deer: where the feet are in the art
const TOWER_S = 1.2;               // screen px per unit of lookout.svg (440 x 780 units)
const TOWER_K = TOWER_S / 1.5;
const GUN_Y = H + 30;           // base of the rifle at the bottom of the screen (H + 30, like the forest)
const JOY_ZONE_X = 750;            // the stick starts in the lower left, but only while walking on the ground
const DOG_K = 0.62;                // the hunting dog's sprite scale (the art is rasterised at 1.5x too): a big dog
const WOUNDED_TINT = 0xff8a8a;     // a deer that was hit once but is still alive

interface DeerView { img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse }

interface CarcassView {
  img: Phaser.GameObjects.Image;
  pool: Phaser.GameObjects.Image;
  marker: Phaser.GameObjects.Text;
  fall: number;      // 0..1: how far it has dropped to the ground (squash)
  poolK: number;     // 0..1: how big the blood pool has grown
}

interface DogView {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  load: Phaser.GameObjects.Image;        // the deer in its mouth, on its back
  color: PetColor;                       // the coat picked in the pet shop
}

export class HuntLookout extends StageScene {
  private sim!: HuntSim;
  private deerViews = new Map<Deer, DeerView>();
  private carcassViews = new Map<Carcass, CarcassView>();
  private dogView?: DogView;

  private gun!: Phaser.GameObjects.Image;          // first person: your rifle at the bottom of the screen
  private towerImg!: Phaser.GameObjects.Image;    // the lookout seen from outside (only while on the ground)
  private towerShadow!: Phaser.GameObjects.Ellipse;
  private tufts: { img: Phaser.GameObjects.Image; z: number; k: number }[] = [];
  private carryImg!: Phaser.GameObjects.Image;
  private shownOy = 0;     // how far the tufts have been pushed down
  private recoil = 0;
  private walkPhase = 0;

  private joy!: Joystick;
  private joyZone = { maxX: 0, minY: 700 };

  private shotC!: Counter;
  private carriedC!: Counter;
  private prompt!: Phaser.GameObjects.Text;
  private ammoGfx!: Phaser.GameObjects.Graphics;
  private actionBtn!: Phaser.GameObjects.Container;
  private actionLabel: string | null = null;   // null: not set yet, so the first refresh always applies
  private arrowL!: Phaser.GameObjects.Text;
  private arrowR!: Phaser.GameObjects.Text;
  private arrowB!: Phaser.GameObjects.Text;
  /** While a delivered deer flies up to the lookout, its sprite is driven by that tween, not by the hunter. */
  private carryLocked = false;

  constructor() { super('HuntLookout'); }

  create(): void {
    // dev only: `?hound` gives you the hunting dog without buying it
    const dev = new URLSearchParams(import.meta.env.DEV ? location.search : '');
    const hasHound = profile.petOwned && profile.pet === 'hound' || dev.has('hound');
    this.sim = new HuntSim({
      weapon: huntWeaponById(huntSave.weapon),
      emit: (e) => this.on(e),
      view: () => this.screenRect,
      dog: hasHound,
      preShot: Number(dev.get('deer')) || 0,   // dev only: `?deer=N` starts with N deer already shot (all lying on the meadow)
    });

    this.backdrop(0x9fd4f5);
    this.fillScreen({ centre: false });   // this camera follows you
    this.onView(() => this.centreCamera(this.sim.lookX));
    this.buildWorld();

    // your own rifle at the bottom of the screen, and the deer on your shoulder when you carry one
    this.gun = this.hud.add(this.add.image(W / 2, GUN_Y + this.drop, this.sim.weapon.tex).setOrigin(0.5, 1).setDepth(2000));
    this.gun.setScale(640 / this.gun.height);
    this.carryImg = this.hud.add(this.add.image(this.screenRect.right - 430, this.screenRect.bottom - 190, 'deer-dead').setScale(0.9).setAngle(-12).setDepth(2100).setVisible(false));

    if (hasHound) this.makeDog();
    this.buildHud();
    this.joy = new Joystick(this, { r: 130, zone: this.joyZone });
    this.sim.listen(this.input);

    this.sim.start();
    this.shotC.set(this.sim.state.shot);
  }

  /** How far below `y` the design area's bottom edge the bottom of the screen is. */
  private get drop(): number { return this.screenRect.bottom - H; }

  // ---------- world and HUD ----------

  private buildWorld(): void {
    for (let i = 0; i < 18; i++) {
      this.add.image(-PAD + i * 330 + Phaser.Math.Between(0, 200), Phaser.Math.Between(60, 340), 'cloud')
        .setScale(Phaser.Math.FloatBetween(0.5, 1.1)).setDepth(-90);
    }
    // The background is a forest: a dark band with two rows of pines in front of it, the far row darker.
    this.add.rectangle(-PAD, HORIZON - 260, W + 2 * PAD, 280, 0x2f7a4a).setOrigin(0).setDepth(-70);
    for (const row of [{ y: HORIZON - 15, k: 0.45, tint: 0x7fa88a, depth: HORIZON - 20 }, { y: HORIZON + 25, k: 0.42, tint: 0xffffff, depth: HORIZON + 20 }]) {
      for (let x = -PAD; x < W + PAD + 80; x += 105) {
        const tex = Math.random() < 0.8 ? 'forest-pine' : 'tree';
        this.add.image(x + Phaser.Math.Between(-25, 25), row.y + Phaser.Math.Between(-12, 12), tex).setOrigin(0.5, 1)
          .setScale(row.k * Phaser.Math.FloatBetween(0.85, 1.1)).setTint(row.tint).setDepth(row.depth);
      }
    }
    this.add.rectangle(-PAD, HORIZON, W + 2 * PAD, H - HORIZON + BLEED, 0x7fc46a).setOrigin(0);
    this.add.rectangle(-PAD, HORIZON - 20, W + 2 * PAD, 40, 0x6ab358).setOrigin(0);
    for (let i = 0; i < 330; i++) {
      const y = Phaser.Math.Between(HORIZON + 30, FRONT + 40);
      const k = Phaser.Math.FloatBetween(0.5, 1);
      const tuft = this.add.image(Phaser.Math.Between(-PAD, W + PAD), y, 'grass-tuft').setOrigin(0.5, 1)
        .setScale(sc(y) * k).setDepth(y - 3);
      if (Math.random() < 0.4) tuft.setTint(0xd8f0a0);
      this.tufts.push({ img: tuft, z: y, k });
    }
    // The lookout is seen from outside only once you climb down (up there you are inside it).
    this.towerShadow = this.add.ellipse(TX, FOOT, 640, 80, 0x000000, 0.25).setDepth(FOOT - 2).setVisible(false);
    this.towerImg = this.add.image(TX, FOOT, 'lookout').setOrigin(0.5, 1).setScale(TOWER_K).setDepth(FOOT).setVisible(false);
  }

  private buildHud(): void {
    this.hud.pin(hudTitle(this, t('hunt.title'), { fade: true }).setDepth(1000), W / 2, HUD.titleY);
    this.shotC = counter(this, SHOOT_GOAL);
    this.carriedC = counter(this, CARRY_GOAL);
    this.hud.pin(this.shotC.label.setDepth(1000), W / 2 - 330, 240);
    this.hud.pin(this.carriedC.label.setDepth(1000), W / 2 + 330, 240);
    this.hud.pin(outlined(text(this, W / 2 - 330, 315, t('hunt.shot'), 44), '#ffffff', 8).setDepth(1000), W / 2 - 330, 315);
    this.hud.pin(outlined(text(this, W / 2 + 330, 315, t('hunt.carried'), 44), '#ffffff', 8).setDepth(1000), W / 2 + 330, 315);
    this.prompt = this.hud.pin(outlined(text(this, W / 2, 420, '', 56), '#ffffff', 10).setDepth(1000), W / 2, 420);
    const hint = this.hud.pin(outlined(text(this, W / 2, 560, t('hunt.hint'), 50), '#ffffff', 8).setDepth(1000), W / 2, 560);
    this.tweens.add({ targets: hint, alpha: 0, delay: 5000, duration: 800 });
    this.ammoGfx = this.hud.add(this.add.graphics().setDepth(5000));
    this.actionBtn = this.hud.pin(tapButton(this, W - 380, 1400, '', () => this.sim.climb()).setDepth(5000), W - 380, 1400);
    this.onView(() => this.ammoGfx.setPosition(this.safeRect.x, this.safeRect.bottom - H));
    // on the ground: arrows to the deer (or the ladder) that are out of sight
    this.arrowL = this.hud.pin(outlined(text(this, 90, 900, '◀', 130), '#ffd23f', 12).setDepth(1000).setAlpha(0), 90, 900);
    this.arrowR = this.hud.pin(outlined(text(this, W - 90, 900, '▶', 130), '#ffd23f', 12).setDepth(1000).setAlpha(0), W - 90, 900);
    this.arrowB = this.hud.pin(outlined(text(this, W / 2 - 420, H - 170, '↓', 150), '#ffd23f', 12).setDepth(1000).setAlpha(0), W / 2 - 420, H - 170);
    for (const a of [this.arrowL, this.arrowR, this.arrowB]) this.tweens.add({ targets: a, scale: 1.2, duration: 450, yoyo: true, repeat: -1 });
  }

  // ---------- what happens in the hunt ----------

  private on(e: HuntEvent): void {
    switch (e.type) {
      case 'spawn': this.addDeer(e.deer, e.fromTrees); break;
      case 'gone': this.removeDeer(e.deer); break;
      case 'wounded':
        sfx.hurt();
        this.deerViews.get(e.deer)!.img.setTint(WOUNDED_TINT);   // a wounded deer stays reddish, bleeds and limps from now on
        break;
      case 'bleed': this.bleed(e.deer, e.drops); break;
      case 'carcass': this.addCarcass(e.carcass, e.falls); break;
      case 'taken': {
        const view = this.carcassViews.get(e.carcass)!;
        view.img.destroy(); view.pool.destroy(); view.marker.destroy();
        this.carcassViews.delete(e.carcass);
        break;
      }
      case 'shot': this.showShot(e.x, e.y); break;
      case 'dry': sfx.click(); break;
      case 'killed':
        sfx.hurt();
        this.shotC.set(this.sim.state.shot);
        break;
      case 'climbed': this.climbed(); break;
      case 'picked':
        this.carryImg.setVisible(true).setAlpha(1);
        sfx.pop();
        break;
      case 'delivered': this.showDelivery(); break;
      case 'dogPicked': sfx.pop(); break;
      case 'dogDelivered':
        this.carriedC.set(this.sim.state.carried);
        sfx.coin();
        break;
      case 'over':
        this.centreCamera(0);
        this.joy.reset();
        break;
      case 'won': this.win(e.stars, { message: 'hunt.win' }); break;
    }
  }

  /** Down from the lookout, or back up: the stick, the rifle and the view change with it. */
  private climbed(): void {
    const up = this.sim.mode === 'tower';
    this.joy.reset();
    this.joyZone.maxX = up ? 0 : JOY_ZONE_X;
    if (up) {
      this.centreCamera(0);
      this.gun.setRotation(0).setY(GUN_Y + this.drop);
      for (const a of [this.arrowL, this.arrowR, this.arrowB]) a.setAlpha(0);
    }
    this.drawMeadow(true);
  }

  private showShot(wx: number, wy: number): void {
    const w = this.sim.weapon;
    this.recoil = 1;
    const rot = Phaser.Math.Clamp(Math.atan2(wx - W / 2, H - wy) * 0.6, -0.5, 0.5);
    this.gun.setRotation(rot);
    sfx[w.sound]();
    if (this.sim.mag.reloading) this.time.delayedCall(250, () => sfx.reload());

    const m = { x: W / 2 + Math.sin(rot) * 600, y: GUN_Y - Math.cos(rot) * 600 }; // the rifle's muzzle
    // on the HUD, so the flash and the tracer are drawn over the rifle (up in the lookout the two cameras line up)
    const flash = this.hud.add(this.add.circle(m.x, m.y, 45, 0xfff3a0).setDepth(3000));
    this.tweens.add({ targets: flash, alpha: 0, scale: 1.8, duration: 130, onComplete: () => flash.destroy() });
    const tracer = this.hud.add(this.add.graphics().setDepth(2999));
    tracer.lineStyle(6, 0xfff3a0, 0.9).lineBetween(m.x, m.y, wx, wy);
    this.tweens.add({ targets: tracer, alpha: 0, duration: 140, onComplete: () => tracer.destroy() });
    const ch = this.hud.add(this.add.image(wx, wy, 'crosshair').setScale(0.5).setDepth(3000));
    this.tweens.add({ targets: ch, alpha: 0, scale: 0.8, duration: 350, onComplete: () => ch.destroy() });
  }

  // ---------- deer ----------

  private addDeer(d: Deer, fromTrees: boolean): void {
    const shadow = this.add.ellipse(d.x, this.sim.sy(d.y), 200, 44, 0x000000, 0.28);
    const img = this.add.image(d.x, this.sim.sy(d.y), 'deer-1').setOrigin(0.5, FEET);
    if (fromTrees) { img.setAlpha(0); shadow.setAlpha(0); this.tweens.add({ targets: [img, shadow], alpha: 1, duration: 600 }); }
    this.deerViews.set(d, { img, shadow });
  }

  private removeDeer(d: Deer): void {
    const view = this.deerViews.get(d)!;
    view.img.destroy(); view.shadow.destroy();
    this.deerViews.delete(d);
  }

  private drawDeer(d: Deer, { img, shadow }: DeerView): void {
    const sy = this.sim.sy(d.y), k = sc(sy), vis = sy <= BEHIND;
    img.setTexture(`deer-${(Math.floor(d.phase) % 2) + 1}`).setVisible(vis).setPosition(d.x, sy - d.bob).setScale(DEER_K * k).setFlipX(d.vx < 0).setDepth(sy);
    shadow.setVisible(vis).setPosition(d.x, sy).setDisplaySize(img.displayWidth * 0.75, 44 * k).setDepth(sy - 2);
  }

  /** Drops of blood from a wounded deer: a burst when it is hit, a few now and then as it limps along. */
  private bleed(d: Deer, n: number): void {
    const sy = this.sim.sy(d.y), k = sc(sy), height = this.deerViews.get(d)!.img.displayHeight;
    for (let i = 0; i < n; i++) {
      const x = d.x + Phaser.Math.Between(-40, 40) * k;
      const y0 = sy - height * Phaser.Math.FloatBetween(0.25, 0.6);
      const drop = this.add.image(x, y0, 'blood-drop').setScale(Phaser.Math.FloatBetween(0.3, 0.6) * Math.max(0.6, k)).setDepth(sy + 4);
      this.tweens.add({ targets: drop, y: sy + Phaser.Math.Between(-10, 20), duration: 350, ease: 'Quad.in' });
      this.tweens.add({ targets: drop, alpha: 0, delay: 1400, duration: 700, onComplete: () => drop.destroy() });
    }
  }

  /** A deer lying on the meadow, with a bobbing arrow to show it can be fetched. `falls`: it drops down first. */
  private addCarcass(c: Carcass, falls: boolean): void {
    const pool = this.add.image(c.x, c.y, 'blood-pool').setAlpha(0.9);
    const img = this.add.image(c.x, c.y, 'deer-dead').setOrigin(0.5, 0.9).setFlipX(c.flip);
    const marker = outlined(text(this, c.x, c.y, '▼', 90), '#ffd23f', 10);
    const view: CarcassView = { img, pool, marker, fall: falls ? 0.05 : 1, poolK: falls ? 0 : 1 };
    if (falls) {
      this.tweens.add({ targets: view, poolK: 1, duration: 700, ease: 'Quad.out' });
      this.tweens.add({ targets: view, fall: 1, duration: 260, ease: 'Back.out' });
    }
    this.carcassViews.set(c, view);
    this.drawCarcass(c, view);
  }

  /** Put a carcass where it is seen from where you are now. */
  private drawCarcass(c: Carcass, { img, pool, marker, fall, poolK }: CarcassView): void {
    const sy = this.sim.sy(c.y), k = sc(sy), vis = sy <= BEHIND;
    img.setVisible(vis).setPosition(c.x, sy).setScale(DEER_K * k, DEER_K * k * fall).setDepth(sy);
    pool.setVisible(vis).setPosition(c.x, sy - 6).setScale(k * 0.85 * poolK).setDepth(sy - 2);
    marker.setVisible(vis).setPosition(c.x, sy - 230 * k + Math.sin(this.time.now * 0.007) * 12).setDepth(1500);
  }

  // ---------- the hunting dog ----------

  private makeDog(): void {
    const { x, z } = this.sim.dog!;
    const shadow = this.add.ellipse(x, z, 170, 36, 0x000000, 0.28);
    const color: PetColor = profile.pet === 'hound' ? profile.color : 'black';   // (the dev-only `?hound` dog is black)
    const img = this.add.image(x, z, houndRunTexture(color, 1)).setOrigin(0.5, FEET);
    const load = this.add.image(x, z, 'deer-dead').setVisible(false);
    this.dogView = { img, shadow, load, color };
  }

  private drawDog(): void {
    const g = this.sim.dog, view = this.dogView;
    if (!g || !view) return;
    const { img, shadow, load, color } = view;
    const sy = this.sim.sy(g.z), k = sc(sy), vis = sy <= BEHIND;
    const bob = g.moving ? Math.abs(Math.sin(g.phase * Math.PI)) * 10 * k : 0;
    img.setTexture(houndRunTexture(color, ((Math.floor(g.phase) % 2) + 1) as 1 | 2)).setVisible(vis).setPosition(g.x, sy - bob).setScale(DOG_K * k).setFlipX(g.vx < 0).setDepth(sy + 1);
    shadow.setVisible(vis).setPosition(g.x, sy).setDisplaySize(img.displayWidth * 0.8, 36 * k).setDepth(sy - 1);
    load.setVisible(vis && this.sim.state.dogCarrying).setPosition(g.x, sy - bob - 105 * k).setScale(0.4 * k).setFlipX(g.vx < 0).setDepth(sy + 2);
  }

  // ---------- the meadow, the hunter and the HUD ----------

  /** Walking forward pushes everything on the meadow down the screen (and makes it bigger, the nearer it gets); things
   *  that end up behind you are hidden. Up in the lookout nothing is pushed. */
  private drawMeadow(force = false): void {
    const { oy, mode } = this.sim;
    if (force || oy !== this.shownOy) {
      this.shownOy = oy;
      for (const tf of this.tufts) {
        const sy = tf.z - oy;
        tf.img.setVisible(sy <= BEHIND).setY(sy).setScale(sc(sy) * tf.k).setDepth(sy - 3);
      }
    }
    const fy = FOOT - oy;
    const k = sc(fy) / sc(FOOT);
    const vis = mode === 'ground' && fy <= BEHIND + 120;
    this.towerShadow.setVisible(vis).setPosition(TX, fy).setScale(k).setDepth(fy - 2);
    this.towerImg.setVisible(vis).setPosition(TX, fy).setScale(TOWER_K * k).setDepth(fy);
    for (const [c, view] of this.carcassViews) this.drawCarcass(c, view);
  }

  private drawHunter(dt: number): void {
    this.recoil = Math.max(0, this.recoil - dt * 6);

    if (this.sim.mode === 'tower') {
      // first person: the rifle kicks back and settles
      this.gun.setPosition(W / 2, GUN_Y + this.drop + this.recoil * 40).setRotation(this.gun.rotation * 0.9)
        .setScale((640 / this.gun.height) * (1 + this.recoil * 0.05));
      return;
    }

    const mag = this.sim.walking;
    if (mag) this.walkPhase += dt * 8 * Math.max(0.5, mag);
    this.centreCamera(this.sim.lookX);
    // the rifle hangs low on the ground and sways as you walk
    this.gun.setPosition(W / 2, GUN_Y + this.drop + 170 + (mag ? Math.sin(this.walkPhase * Math.PI) * 14 : 0)).setRotation(0.12)
      .setScale(640 / this.gun.height);
    if (this.sim.state.carrying && !this.carryLocked) this.carryImg.setVisible(true).setAlpha(1).setPosition(this.screenRect.right - 430, this.screenRect.bottom - 190).setScale(0.9);
    const arrows = this.sim.arrows;
    this.arrowL.setAlpha(arrows.left ? 0.9 : 0);
    this.arrowR.setAlpha(arrows.right ? 0.9 : 0);
    this.arrowB.setAlpha(arrows.behind ? 0.9 : 0);
  }

  /** The deer you brought flies up into the lookout, and the coins with it. */
  private showDelivery(): void {
    this.carriedC.set(this.sim.state.carried);
    sfx.coin();
    this.tweens.add({
      targets: this.carryImg, y: this.carryImg.y - 450, alpha: 0, scale: 0.3, duration: 500, ease: 'Cubic.in',
      onComplete: () => this.carryImg.setVisible(false),
    });
    this.carryLocked = true;
    this.time.delayedCall(520, () => { this.carryLocked = false; });
    const coin = this.hud.add(this.add.image(this.screenRect.centerX, this.screenRect.y + this.screenRect.height * 0.6, 'coin').setScale(0.6).setDepth(3000));
    this.tweens.add({ targets: coin, y: coin.y - 200, alpha: 0, duration: 900, onComplete: () => coin.destroy() });
  }

  private drawAmmo(): void {
    const g = this.ammoGfx.clear();
    const { mag, weapon, mode } = this.sim;
    const n = weapon.mag, pw = 26, ph = 56, gap = 14;
    const x0 = 150;                   // bottom left, so the rifle in the middle stays clear
    for (let i = 0; i < n; i++) {
      const full = i < mag.ammo;
      g.fillStyle(full ? 0xffd23f : 0xffffff, full ? 1 : 0.25).fillRoundedRect(x0 + i * (pw + gap), 1430, pw, ph, 8);
      g.lineStyle(5, INK, full ? 1 : 0.4).strokeRoundedRect(x0 + i * (pw + gap), 1430, pw, ph, 8);
    }
    if (mag.reloading) {
      g.fillStyle(0xffffff, 0.5).fillRoundedRect(150, 1500, 300, 14, 7);
      g.fillStyle(0x3fa7ff).fillRoundedRect(150, 1500, 300 * mag.reloadProgress, 14, 7);
    }
    this.ammoGfx.setAlpha(mode === 'tower' ? 1 : 0.35);
  }

  /** The climb button and the line that says what to do with the deer. */
  private drawPrompts(): void {
    const button = this.sim.button;
    const label = button === 'down' ? `⬇ ${t('hunt.down')}` : button === 'up' ? `⬆ ${t('hunt.up')}` : '';
    if (label !== this.actionLabel) {
      this.actionLabel = label;
      (this.actionBtn.list[1] as Phaser.GameObjects.Text).setText(label);
      this.actionBtn.setVisible(label !== '');
      if (label) this.actionBtn.setInteractive(); else this.actionBtn.disableInteractive();
    }
    const prompt = this.sim.prompt;
    const words = prompt === 'deliver' ? t('hunt.deliver') : prompt === 'fetch' ? t('hunt.fetch') : '';
    if (this.prompt.text !== words) this.prompt.setText(words);
  }

  update(_t: number, delta: number): void {
    this.sim.update(delta, this.joy.read());
    this.drawHunter(Math.min(delta, 50) / 1000);
    this.drawMeadow();
    this.drawDog();
    for (const [d, view] of this.deerViews) this.drawDeer(d, view);
    this.drawAmmo();
    this.drawPrompts();
  }
}
