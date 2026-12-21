import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { huntSave, saveHunt } from './huntSave';
import { profile } from '../../../core/profile';
import { totalStars } from '../../../core/stages';
import { text, tapButton } from '../../../core/touch';
import { coinCounter, hudTitle, outlined, pay, priceTag, type CoinCounter, band } from '../../../core/ui';
import { rackTap } from '../../../core/rack';
import { answerTap, ownedLabel, paintCard, weaponCard, type Card } from '../../../core/shop';
import { t } from '../../../i18n';
import { HUNT_WEAPONS, unlocked, type HuntWeapon } from './huntWeapons';

interface Offer extends Card { w: HuntWeapon; status: Phaser.GameObjects.Text; price: Phaser.GameObjects.Container; need: Phaser.GameObjects.Text }

const CARD_W = 440;
const CARD_GAP = 480;

/** Buy hunting rifles with coins (a rifle also needs a total number of stars, which are only counted, never spent) and
 *  pick the one to take to the lookout. Every door of the lookout leads here first, then on to the hunt. */
export class HuntShop extends StageScene {
  private cards: Offer[] = [];
  private wallet!: CoinCounter;

  constructor() { super('HuntShop'); }

  create(): void {
    this.backdrop(0xdff1d0);
    band(this, 1250, 286, 0xb9dca0);
    hudTitle(this, t('hunt.shop.title'));
    this.wallet = coinCounter(this);
    outlined(text(this, W / 2, 240, `⭐ ${totalStars()}`, 80));
    text(this, W / 2, 1222, t('shop.earn'), 44).setWordWrapWidth(W - 300);

    const x0 = W / 2 - CARD_GAP * (HUNT_WEAPONS.length - 1) / 2;
    HUNT_WEAPONS.forEach((w, i) => {
      const x = x0 + i * CARD_GAP;
      const card = weaponCard(this, x, { width: CARD_W, wrap: CARD_W - 30, name: t(w.name), tex: w.tex }, () => this.tap(offer));
      const offer: Offer = {
        ...card, w,
        price: priceTag(this, x, 1110, w.price, 70),
        need: text(this, x, 1110, t('hunt.shop.stars', { n: w.stars }), 46),
        status: text(this, x, 1110, '', 60),
      };
      this.cards.push(offer);
    });

    tapButton(this, W / 2, 1400, t('hunt.shop.go'), () => this.go());
    this.refresh();
  }

  private refresh(): void {
    this.wallet.label.setText(String(profile.coins));
    const stars = totalStars();
    for (const c of this.cards) {
      const owned = huntSave.owned.includes(c.w.id);
      const equipped = huntSave.weapon === c.w.id;
      const open = unlocked(c.w, stars);
      paintCard(c, equipped);
      c.price.setVisible(!owned && open);
      c.need.setVisible(!owned && !open);
      c.status.setVisible(owned);
      if (owned) ownedLabel(c.status, equipped);
      c.gun.setAlpha(owned || (open && profile.coins >= c.w.price) ? 1 : 0.55);
    }
  }

  private tap(c: Offer): void {
    const { id, price } = c.w;
    answerTap(this, c, rackTap(huntSave, id, price, (n) => pay(this, this.wallet, n), unlocked(c.w, totalStars())));
    saveHunt();
    this.refresh();
  }

  private go(): void {
    saveHunt();
    this.fadeToScene('HuntLookout');
  }
}
