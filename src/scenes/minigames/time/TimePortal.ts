import { W } from '../../../core/layout';
import { GameScene } from '../../../core/GameScene';
import { sfx } from '../../../core/sfx';
import { groups, groupStars, type GroupId } from '../../../core/stages';
import { text } from '../../../core/touch';
import { INK } from '../../../core/theme';
import { circleButton, guardedTap, starRow } from '../../../core/ui';
import { t } from '../../../i18n';

const CARD_W = 760;
const CARD_H = 820;
const ERAS: { era: GroupId; icon: string; color: number }[] = [
  { era: 'rome', icon: 'roman-helmet', color: 0xf6e2b8 },
  { era: 'west', icon: 'west-sheriff', color: 0xf3c9a0 },
];

/** Inside the time portal: pick where (and when) to go. ◀ steps back into the town. */
export class TimePortal extends GameScene {
  constructor() { super('TimePortal'); }

  create(): void {
    this.fadeInScene(0x2a1b5c);
    const swirl = this.add.image(W / 2, 830, 'portal-swirl').setScale(4).setAlpha(0.25);
    this.tweens.add({ targets: swirl, angle: 360, duration: 9000, repeat: -1 });
    text(this, W / 2, 180, t('time.title'), 110).setColor('#ffffff');
    circleButton(this, '◀', () => this.goBack());
    ERAS.forEach(({ era, icon, color }, i) => {
      const x = W / 2 + (i - 0.5) * (CARD_W + 100);
      const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, color).setStrokeStyle(10, INK);
      const img = this.add.image(0, -40, icon);
      img.setScale(420 / Math.max(img.width, img.height));
      const label = text(this, 0, CARD_H / 2 - 100, t(groups[era].title), 80);
      const stars = starRow(this, 0, -CARD_H / 2 + 90, groupStars(era), 0.5);
      const card = this.add.container(x, 850, [bg, img, label, ...stars]).setSize(CARD_W, CARD_H).setInteractive();
      this.tweens.add({ targets: img, y: -65, duration: 700 + i * 150, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      card.on('pointerdown', guardedTap(this, () => {
        if (this.leaving) return;
        sfx.whoosh();
        this.fadeToScene(groups[era].lobby!, undefined, 600);
      }));
    });
  }
}
