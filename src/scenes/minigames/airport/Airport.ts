import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { profile, petTexture } from '../../../core/profile';
import { sfx } from '../../../core/sfx';
import { tapButton, text } from '../../../core/touch';
import { coinCounter, hudTitle, pay, priceTag, type CoinCounter } from '../../../core/ui';
import { t } from '../../../i18n';
import { ticketPrice } from './airportLogic';

/** The airport: buy a ticket (100 coins, 1000 with a pet along), the plane takes off and flies to the sea island. */
export class Airport extends StageScene {
  private wallet!: CoinCounter;
  private plane!: Phaser.GameObjects.Image;
  private flying = false;

  constructor() { super('Airport'); }

  create(): void {
    this.flying = false;
    this.backdrop(0xbfe8ff);
    this.add.image(W * 0.2, 330, 'cloud').setScale(1.4).setAlpha(0.9);
    this.add.image(W * 0.8, 240, 'cloud').setScale(1.1).setAlpha(0.9);
    this.add.rectangle(0, 1000, W, 536, 0x7d8794).setOrigin(0);
    for (let x = 80; x < W; x += 260) this.add.rectangle(x, 1230, 140, 18, 0xffffff).setOrigin(0, 0.5);
    hudTitle(this, t('airport.title'));
    this.wallet = coinCounter(this);

    this.plane = this.add.image(W / 2, 880, 'plane').setScale(1.3).setDepth(2);
    this.tweens.add({ targets: this.plane, y: this.plane.y - 14, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const withPet = profile.petOwned;
    if (withPet) {
      const pet = this.add.image(W / 2 - 520, 1080, petTexture(profile.pet, profile.color)).setOrigin(0.5, 1).setScale(0.45).setDepth(3);
      this.tweens.add({ targets: pet, y: pet.y - 20, duration: 400, yoyo: true, repeat: -1 });
      text(this, W / 2 - 520, 1110, t('airport.pet'), 48);
    }
    priceTag(this, W / 2, 1180, ticketPrice(withPet), 110);
    tapButton(this, W / 2, 1380, t('airport.buy'), () => this.buy());
  }

  private buy(): void {
    if (this.flying) return;
    if (!pay(this, this.wallet, ticketPrice(profile.petOwned))) return;
    this.flying = true;
    sfx.ding();
    this.time.delayedCall(500, () => sfx.whoosh());
    this.tweens.killTweensOf(this.plane);
    this.tweens.add({
      targets: this.plane, x: W + 500, y: 250, angle: -14, duration: 2200, delay: 500, ease: 'Quad.in',
      onComplete: () => this.fadeToScene('SeaIsland'),
    });
  }
}
