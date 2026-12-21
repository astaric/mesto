import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { forestSave, saveForest } from './forestSave';
import { profile, spend } from '../../../core/profile';
import { rackTap } from '../../../core/rack';
import { answerTap, ownedLabel, paintCard, refuse, weaponCard, type Card } from '../../../core/shop';
import { text, tapButton } from '../../../core/touch';
import { coinCounter, hudTitle, placePrice, type CoinCounter, band } from '../../../core/ui';
import { t } from '../../../i18n';
import { WEAPONS, type Weapon } from './weapons';
import { INK_CSS } from '../../../core/theme';

interface Offer extends Card { w: Weapon; status: Phaser.GameObjects.Text; coin: Phaser.GameObjects.Image; x: number }

/** Spend forest coins on weapons and pick the one to take along. Reached from the forest gate in town (the first time) and from the end-of-run screen; both go on to the run. */
export class ForestShop extends StageScene {
  private cards: Offer[] = [];
  private wallet!: CoinCounter;

  constructor() { super('ForestShop'); }

  create(): void {
    this.backdrop(0xdff1d0);
    band(this, 1250, 286, 0xb9dca0);
    hudTitle(this, t('shop.title'));
    this.wallet = coinCounter(this);
    text(this, W / 2, 1222, t('shop.earn'), 44).setWordWrapWidth(W - 300);

    WEAPONS.forEach((w, i) => {
      const x = 224 + i * 400;
      const card = weaponCard(this, x, { width: 370, wrap: 350, name: t(w.name), tex: w.tex }, () => this.tap(offer));
      const offer: Offer = {
        ...card, w, x,
        coin: this.add.image(x, 1110, 'coin').setScale(0.55),
        status: text(this, x, 1110, '', 70),
      };
      this.cards.push(offer);
    });

    tapButton(this, W / 2, 1400, t('shop.go'), () => this.go());
    this.refresh();
  }

  private refresh(): void {
    this.wallet.label.setText(String(profile.coins));
    for (const c of this.cards) {
      const owned = forestSave.owned.includes(c.w.id);
      const equipped = forestSave.weapon === c.w.id;
      paintCard(c, equipped);
      c.coin.setVisible(!owned);
      if (!owned) {
        c.status.setText(String(c.w.price)).setColor(profile.coins >= c.w.price ? INK_CSS : '#b5a79a');
        placePrice(c.coin, c.status, c.x, { coin: -64, label: 20 });
        c.gun.setAlpha(profile.coins >= c.w.price ? 1 : 0.55);
      } else {
        ownedLabel(c.status.setX(c.x), equipped);
        c.gun.setAlpha(1);
      }
    }
  }

  private tap(c: Offer): void {
    const tap = rackTap(forestSave, c.w.id, c.w.price, spend);
    if (tap === 'poor') refuse(this, c);
    else answerTap(this, c, tap);
    saveForest();
    this.refresh();
  }

  private go(): void {
    saveForest();
    this.fadeToScene('ForestRun');
  }
}
