import Phaser from 'phaser';
import { W, H } from '../../../core/layout';
import { GameScene } from '../../../core/GameScene';
import { Joystick } from '../../../core/Joystick';
import { sfx } from '../../../core/sfx';
import { enterStage, hubScene, journeys, leaveSeries, progress, starsEarned } from '../../../core/stages';
import { text } from '../../../core/touch';
import { circleButton, coinCounter, outlined, starRow } from '../../../core/ui';
import { t } from '../../../i18n';
import { inDoorZone, exitPoint } from '../../city/town';
import { addPortal } from './portal';

const SPEED = 560;
const DOOR_Y = 800;
const DOOR_X: Record<string, number> = { pottery: 400, forge: 1024, army: 1648 };
const HOME = { x: 1650, y: 1340 }; // the portal back to the town

/** The Roman camp beyond the time portal: walk into the pottery, the smithy or the army; the portal leads home. */
export class RomeCamp extends GameScene {
  private player!: Phaser.GameObjects.Container;
  private body!: Phaser.GameObjects.Image;
  private joy!: Joystick;

  constructor() { super('RomeCamp'); }

  create(): void {
    this.fadeInScene(0xe8d29a);
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0xbfe3ff).fillRect(0, 0, W, 320);
    g.fillStyle(0xd9bb78).fillRect(0, DOOR_Y, W, 240);
    g.fillStyle(0xc9a865);
    for (let i = 0; i < 90; i++) g.fillEllipse((i * 397) % W, DOOR_Y + 30 + ((i * 131) % 200), 60, 24);
    for (const x of [90, 730, 1320, 1960]) this.add.image(x, DOOR_Y - 20, 'rome-cypress').setOrigin(0.5, 1).setDepth(DOOR_Y - 20).setScale(0.8);

    for (const stage of journeys.rome.stages) {
      const x = DOOR_X[stage.id];
      const house = this.add.image(x, DOOR_Y, `rome-${stage.id}`).setOrigin(0.5, 1).setDepth(DOOR_Y).setScale(0.62);
      const top = DOOR_Y - house.displayHeight;
      outlined(text(this, x, top - 40, t(stage.label), 64));
      starRow(this, x, top - 120, starsEarned('rome', stage.id), 0.35);
    }
    addPortal(this, HOME.x, HOME.y);
    outlined(text(this, HOME.x, HOME.y - 400, t('rome.home'), 56)).setDepth(HOME.y);

    text(this, W / 2, 100, t('journey.rome'), 100);
    coinCounter(this);
    circleButton(this, '◀', () => this.goHome());

    // Start in front of the house you left, or by the portal when you have just arrived.
    const at = DOOR_X[progress.building ?? ''];
    const start = at ? exitPoint({ x: at, y: DOOR_Y }) : { x: HOME.x - 260, y: HOME.y };
    this.body = this.add.image(0, 0, 'person').setOrigin(0.5, 1).setScale(0.55);
    this.player = this.add.container(start.x, start.y, [this.add.ellipse(0, 0, 110, 36, 0x000000, 0.22), this.body]).setDepth(start.y);
    this.joy = new Joystick(this, { x: 260, y: H - 260, r: 140, zone: { maxX: 640, minY: 900 } });
  }

  update(_t: number, delta: number): void {
    if (this.leaving) return;
    const v = this.joy.read();
    const step = SPEED * Math.min(delta, 50) / 1000;
    this.player.x = Phaser.Math.Clamp(this.player.x + v.x * step, 80, W - 80);
    this.player.y = Phaser.Math.Clamp(this.player.y + v.y * step, DOOR_Y + 8, H - 40);
    this.player.setDepth(this.player.y);
    if (v.lengthSq() > 0.01) {
      if (Math.abs(v.x) > 0.1) this.body.setFlipX(v.x < 0);
      this.body.setAngle(Math.sin(this.time.now / 70) * 4);
    } else this.body.setAngle(0);

    if (inDoorZone(HOME, this.player.x, this.player.y)) { this.goHome(); return; }
    const stage = journeys.rome.stages.find((s) => inDoorZone({ x: DOOR_X[s.id], y: DOOR_Y }, this.player.x, this.player.y));
    if (stage) {
      sfx.whoosh();
      const to = enterStage(stage);
      this.fadeToScene(to.scene, to.data);
    }
  }

  private goHome(): void {
    if (this.leaving) return;
    sfx.whoosh();
    this.player.setAlpha(0.4);
    leaveSeries('portal');
    this.fadeToScene(hubScene(), undefined, 600);
  }
}

