import Phaser from 'phaser';
import { W, H } from '../../../core/layout';
import { GameScene } from '../../../core/GameScene';
import { Joystick } from '../../../core/Joystick';
import { sfx } from '../../../core/sfx';
import { groups, openStage, starsEarned, type GroupId } from '../../../core/stages';
import { text } from '../../../core/touch';
import { circleButton, coinCounter, outlined, starRow } from '../../../core/ui';
import { t } from '../../../i18n';
import { inDoorZone, exitPoint } from '../../city/town';
import { addPortal } from './portal';
import type { SceneKey } from '../../../core/names';

const SPEED = 560;
export const DOOR_Y = 800;
const HOME = { x: 1650, y: 1340 }; // the portal back to the town

/** A place beyond the time portal, one screen: walk into its houses (the stages of group `era`); the portal or ◀ leads home.
 *  A subclass names the era, says where each door is and draws the ground. Each stage's house is the texture `<era>-<stage id>`. */
export abstract class EraCamp extends GameScene {
  protected abstract readonly era: GroupId;
  protected abstract readonly doorX: Record<string, number>;
  protected abstract readonly sky: number;
  protected abstract readonly houseScale: number;
  private player!: Phaser.GameObjects.Container;
  private body!: Phaser.GameObjects.Image;
  private joy!: Joystick;

  /** Ground and scenery, behind the houses. */
  protected abstract drawPlace(): void;

  private from?: string; // the house to stand in front of; none: by the portal

  init(data: { door?: string }): void { this.from = data.door; }

  create(): void {
    this.fadeInScene(this.sky);
    this.drawPlace();
    for (const stage of groups[this.era].stages) {
      const x = this.doorX[stage.id];
      const house = this.add.image(x, DOOR_Y, `${this.era}-${stage.id}`).setOrigin(0.5, 1).setDepth(DOOR_Y).setScale(this.houseScale);
      const top = DOOR_Y - house.displayHeight;
      outlined(text(this, x, top - 40, t(stage.label), 56));
      starRow(this, x, top - 120, starsEarned(this.era, stage.id), 0.35);
    }
    addPortal(this, HOME.x, HOME.y);
    outlined(text(this, HOME.x, HOME.y - 400, t('time.home'), 56)).setDepth(HOME.y);

    text(this, W / 2, 100, t(groups[this.era].title), 100);
    coinCounter(this);
    circleButton(this, '◀', () => this.goHome());

    // Start in front of the house you left, or by the portal when you have just arrived.
    const at = this.doorX[this.from ?? ''];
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
    const stage = groups[this.era].stages.find((s) => inDoorZone({ x: this.doorX[s.id], y: DOOR_Y }, this.player.x, this.player.y));
    if (stage) {
      sfx.whoosh();
      this.openGame(() => openStage(this.era, stage, { scene: this.sys.settings.key as SceneKey, data: { door: stage.id } }));
    }
  }

  private goHome(): void {
    if (this.leaving) return;
    sfx.whoosh();
    this.player.setAlpha(0.4);
    this.goBack(600); // the camp is the same visit as the portal: back to its door in town
  }
}
