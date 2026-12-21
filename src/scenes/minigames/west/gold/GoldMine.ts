import { W } from '../../../../core/layout';
import { GameScene } from '../../../../core/GameScene';
import { sfx } from '../../../../core/sfx';
import { visit } from '../../../../core/nav';
import type { Key } from '../../../../i18n';
import { t } from '../../../../i18n';
import { text } from '../../../../core/touch';
import { INK } from '../../../../core/theme';
import { circleButton, guardedTap } from '../../../../core/ui';
import type { SceneKey } from '../../../../core/names';

const WAYS: { scene: SceneKey; icon: string; label: Key }[] = [
  { scene: 'GoldDig', icon: 'west-miner', label: 'gold.dig' },
  { scene: 'GoldCart', icon: 'west-cart', label: 'gold.cart' },
  { scene: 'GoldPan', icon: 'west-pan', label: 'gold.pan' },
  { scene: 'GoldClaw', icon: 'west-claw', label: 'gold.claw' },
];
const CARD_W = 720;
const CARD_H = 520;

/** At the gold mine: pick how to get the gold. */
export class GoldMine extends GameScene {
  constructor() { super('GoldMine'); }

  create(): void {
    this.fadeInScene(0x6b4a32);
    text(this, W / 2, 140, t('stage.gold'), 110).setColor('#ffffff');
    circleButton(this, '◀', () => this.goBack());
    WAYS.forEach(({ scene, icon, label }, i) => {
      const x = W / 2 + ((i % 2) - 0.5) * (CARD_W + 80), y = 570 + Math.floor(i / 2) * (CARD_H + 60);
      const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, 0xf3dfb8).setStrokeStyle(10, INK);
      const img = this.add.image(0, -60, icon);
      img.setScale(330 / Math.max(img.width, img.height));
      const name = text(this, 0, CARD_H / 2 - 65, t(label), 64);
      const card = this.add.container(x, y, [bg, img, name]).setSize(CARD_W, CARD_H).setInteractive();
      this.tweens.add({ targets: img, y: -80, duration: 700 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      card.on('pointerdown', guardedTap(this, () => {
        if (this.leaving) return;
        sfx.whoosh();
        this.openGame(() => { visit({ back: { scene: 'GoldMine' } }); return { scene }; });
      }));
    });
  }
}
