import { W } from '../../../core/layout';
import { GameScene } from '../../../core/GameScene';
import { sfx } from '../../../core/sfx';
import { enterStage, hubScene, journeys, leaveSeries, starsEarned, type Stage } from '../../../core/stages';
import { text } from '../../../core/touch';
import { INK } from '../../../core/theme';
import { circleButton, guardedTap, starRow } from '../../../core/ui';
import { t } from '../../../i18n';
import { modeButton } from './sport';

const CARD_W = 560;
const CARD_H = 540;
const COLORS = [0xdcf5d0, 0xd9f2ff, 0xffe1c4, 0xe8f6ff, 0xffe9a8, 0xffe0e0];

/** The stadium's lobby: one card per sport, any of them, as often as you like. ◀ goes back to the town. */
export class Stadium extends GameScene {
  constructor() { super('Stadium'); }

  create(): void {
    this.fadeInScene(0xbfe6b8);
    text(this, W / 2, 140, t('journey.stadium'), 120);
    // one child against the computer, or two together (football, table tennis, hockey, basketball)
    modeButton(this, W - 200, 140);
    circleButton(this, '◀', () => {
      if (this.leaving) return;
      leaveSeries('stadium');
      this.fadeToScene(hubScene());
    });
    // two rows of three
    journeys.stadium.stages.forEach((st, i) => {
      this.addCard(st, i, W / 2 + (i % 3 - 1) * (CARD_W + 80), i < 3 ? 560 : 1150);
    });
  }

  private addCard(stage: Stage, i: number, x: number, y: number): void {
    const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, COLORS[i]).setStrokeStyle(10, INK);
    const icon = this.add.image(0, -40, stage.icon);
    icon.setScale(250 / Math.max(icon.width, icon.height));
    const label = text(this, 0, CARD_H / 2 - 70, t(stage.label), 60);
    const stars = starRow(this, 0, -CARD_H / 2 + 60, starsEarned('stadium', stage.id), 0.4);
    const card = this.add.container(x, y, [bg, icon, ...stars, label]).setSize(CARD_W, CARD_H).setInteractive();
    this.tweens.add({ targets: icon, y: -60, duration: 600 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    card.on('pointerdown', guardedTap(this, () => {
      if (this.leaving) return;
      sfx.whoosh();
      const to = enterStage(stage);
      this.fadeToScene(to.scene, to.data);
    }));
  }
}
