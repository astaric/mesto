import Phaser from 'phaser';
import { W } from '../core/layout';
import { currentJourney, enterStage, progress, totalStars } from '../core/stages';
import { petTexture, profile } from '../core/profile';
import { sfx } from '../core/sfx';
import { text } from '../core/touch';
import { GameScene } from '../core/GameScene';
import { Joystick } from '../core/Joystick';
import { circleButton, outlined } from '../core/ui';
import { t } from '../i18n';
import { NORTH, START, WORLD_H, WORLD_W, exitPoint, inDoorZone, isBlocked, type Rect } from './city/town';
import { TownView, type Door } from './city/draw';
import { doorstep, findPath, followPath, tappedDoor, type Point } from './city/path';

const SPEED = 560;
const JOY = { x: 300, y: 1250, r: 140 };

/** Top-down-ish town: walk with the joystick or tap where to go, step into a building's door to play its game. */
export class CityHub extends GameScene {
  private player!: Phaser.GameObjects.Container;
  private body!: Phaser.GameObjects.Image;
  private pet?: Phaser.GameObjects.Image;
  private walls: Rect[] = [];
  private doors: Door[] = [];
  private joy!: Joystick;
  private path: Point[] = []; // where a tap is taking the player; empty when they walk by hand or stand
  private marker!: Phaser.GameObjects.Ellipse;
  private rightHud: { o: Phaser.GameObjects.GameObject & { x: number; y: number }; fromRight: number }[] = [];
  private hint!: Phaser.GameObjects.Text;
  private home!: Phaser.GameObjects.Container;

  constructor() { super('CityHub'); }

  create(): void {
    this.fadeInScene(0x7fd69a);
    this.cameras.main.setBounds(0, -NORTH, WORLD_W, WORLD_H + NORTH);

    this.path = [];
    const town = new TownView(this, currentJourney().stages);
    this.walls = town.walls;
    this.doors = town.doors;

    // Player (+ the pet you bought, once you have one), starting at the door you just left.
    const door = this.doors.find(d => d.stage.id === progress.building);
    const start = door ? exitPoint(door) : START;
    const shadow = this.add.ellipse(0, 0, 110, 36, 0x000000, 0.22);
    this.body = this.add.image(0, 0, 'person').setOrigin(0.5, 1).setScale(0.5);
    this.player = this.add.container(start.x, start.y, [shadow, this.body]);
    if (profile.petOwned) this.pet = this.add.image(start.x - 90, start.y + 10, petTexture(profile.pet, profile.color)).setOrigin(0.5, 1).setScale(profile.pet === 'hound' ? 0.4 : 0.3);

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.centerOn(start.x, start.y);

    this.buildHud();

    this.fillScreen({ centre: false });
    this.setupInput();
    this.pin(this.home, 100, 100);
    this.onView(() => this.placeHud(this.safeRect));
    this.cameras.main.centerOn(start.x, start.y);
  }

  /** The camera follows the player, so the HUD is in screen coordinates: keep it against the screen's edges. */
  private placeHud(safe: Phaser.Geom.Rectangle): void {
    this.rightHud.forEach(r => { r.o.x = safe.right - r.fromRight; r.o.y = safe.y + 90; });
    this.hint.setPosition(safe.centerX, safe.y + 140);
  }

  // ---------- HUD + input ----------

  private buildHud(): void {
    const fixed = <T extends Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T): T => o.setScrollFactor(0).setDepth(5000);
    // right-hand counters keep their distance from the right edge (see placeHud)
    this.rightHud = [
      { o: fixed(this.add.image(0, 90, 'coin').setScale(0.7)), fromRight: 590 },
      { o: fixed(outlined(text(this, 0, 90, String(profile.coins), 80))), fromRight: 460 },
      { o: fixed(this.add.image(0, 90, 'star').setScale(0.55)), fromRight: 850 },
      { o: fixed(outlined(text(this, 0, 90, String(totalStars()), 80))), fromRight: 740 },
    ];
    this.hint = fixed(outlined(text(this, W / 2, 140, t('city.hint'), 90), '#ffffff', 14));
    this.tweens.add({ targets: this.hint, alpha: 0, delay: 4500, duration: 600 });

    // leave the town
    this.home = fixed(circleButton(this, '⌂', () => this.leaveTown(), { fontSize: 80, dy: 4 }));
  }

  private setupInput(): void {
    this.joy = new Joystick(this, { ...JOY, zone: { maxX: 520, minY: 1030 }, depth: 5000 });
    this.marker = this.add.ellipse(0, 0, 90, 44).setStrokeStyle(10, 0xffffff).setDepth(-8000).setVisible(false);
    this.tweens.add({ targets: this.marker, scale: 1.3, duration: 450, yoyo: true, repeat: -1 });
    // registered after the joystick's own listener, so `owns` already knows the finger that took the stick
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      if (this.leaving || over.length || this.joy.owns(p)) return;
      this.walkTo(p.worldX, p.worldY);
    });
  }

  /** Walk to a tapped spot around the buildings; a tap on a building walks in through its door. */
  private walkTo(x: number, y: number): void {
    const door = tappedDoor(this.doors, x, y);
    // other doors count as solid, or the way past a building would lead into it
    const solid = (px: number, py: number): boolean => isBlocked(this.walls, px, py) || this.doors.some(d => d !== door && inDoorZone(d, px, py));
    this.path = findPath(solid, this.player, door ? doorstep(door) : { x, y });
    const end = this.path[this.path.length - 1];
    if (end) this.marker.setPosition(end.x, end.y).setVisible(true);
    else this.marker.setVisible(false);
  }

  // ---------- per-frame ----------

  update(_t: number, delta: number): void {
    if (this.leaving || !this.player) return;
    const dt = Math.min(delta, 50) / 1000;

    const v = this.joy.read();
    const byHand = v.lengthSq() > 0.01;
    if (byHand) this.path = [];
    const moving = byHand || this.path.length > 0;
    let heading = v.x; // which way to face

    if (byHand) {
      // Slide along walls: try each axis on its own.
      const nx = this.player.x + v.x * SPEED * dt;
      if (!isBlocked(this.walls, nx, this.player.y)) this.player.x = nx;
      const ny = this.player.y + v.y * SPEED * dt;
      if (!isBlocked(this.walls, this.player.x, ny)) this.player.y = ny;
    } else if (moving) {
      const next = followPath(this.player, this.path, SPEED * dt);
      heading = (next.x - this.player.x) / (SPEED * dt);
      this.player.setPosition(next.x, next.y);
    }
    if (!this.path.length) this.marker.setVisible(false);

    if (moving) {
      if (Math.abs(heading) > 0.1) this.body.setFlipX(heading < 0);
      this.body.setAngle(Math.sin(this.time.now / 70) * 4);
    } else {
      this.body.setAngle(0);
    }
    this.player.setDepth(this.player.y);

    if (this.pet) {
      const side = this.body.flipX ? 1 : -1;
      const tx = this.player.x + side * 100, ty = this.player.y + 8;
      this.pet.x += (tx - this.pet.x) * 0.08;
      const moved = Math.abs(tx - this.pet.x) > 6 || Math.abs(ty - this.pet.y) > 6;
      this.pet.y += (ty - this.pet.y) * 0.08;
      this.pet.y -= moved ? Math.abs(Math.sin(this.time.now / 90)) * 8 : 0;
      this.pet.setFlipX(this.pet.x > this.player.x).setDepth(this.pet.y);
    }

    this.checkDoors();
  }

  private checkDoors(): void {
    for (let i = 0; i < this.doors.length; i++) {
      const d = this.doors[i];
      if (inDoorZone(d, this.player.x, this.player.y)) { this.enter(d); return; }
    }
  }

  private enter(d: Door): void {
    const stage = d.stage;
    const target = enterStage(stage);
    sfx.whoosh();
    this.path = [];
    this.marker.setVisible(false);
    this.tweens.add({ targets: this.player, x: d.x, y: d.y - 20, scale: 0.7, alpha: 0, duration: 450 });
    if (this.pet) this.tweens.add({ targets: this.pet, x: d.x, y: d.y, alpha: 0, duration: 450 });
    this.fadeToScene(target.scene, target.data, 500);
  }

  private leaveTown(): void {
    this.fadeToScene('Title', undefined, 300);
  }
}
