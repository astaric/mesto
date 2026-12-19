import Phaser from 'phaser';
import { H, W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { profile, petTexture } from '../../../core/profile';
import { sfx } from '../../../core/sfx';
import { tapButton, text } from '../../../core/touch';
import { coinCounter, hudTitle, pay, priceTag, type CoinCounter } from '../../../core/ui';
import { t } from '../../../i18n';
import { ticketPrice } from './airportLogic';

/** The airport: in the hall you buy a ticket from the seller at the counter (100 coins, 1000 with a pet along). Only then
 *  do you step out to the runway, where the plane takes off for the sea island. */
export class Airport extends StageScene {
  private wallet!: CoinCounter;
  private hall!: Phaser.GameObjects.Container;
  private buying = false;

  constructor() { super('Airport'); }

  create(): void {
    this.buying = false;
    this.backdrop(0xf3ead8);

    const hall: Phaser.GameObjects.GameObject[] = [];
    hall.push(this.add.rectangle(0, 0, W, 1000, 0xf8f1e2).setOrigin(0));
    hall.push(this.add.rectangle(0, 700, W, 300, 0xe8dcc2).setOrigin(0));                   // wainscot
    hall.push(this.add.rectangle(0, 1000, W, 536, 0xc9b99a).setOrigin(0));
    for (let x = 0; x < W; x += 256) for (let y = 1000; y < H; y += 128) {                   // floor tiles
      hall.push(this.add.rectangle(x, y, 256, 128, ((x / 256 + (y - 1000) / 128) % 2 ? 0xd6c8a8 : 0xc9b99a)).setOrigin(0));
    }
    hall.push(this.add.rectangle(W / 2, 560, 1000, 340, 0xbfe8ff).setStrokeStyle(14, 0x5a3a22)); // window with nothing but sky
    hall.push(this.add.circle(W / 2 + 300, 480, 60, 0xffe066));
    hall.push(this.add.image(W / 2 - 200, 600, 'cloud').setScale(0.8).setAlpha(0.95));
    hall.push(this.add.rectangle(W / 2, 560, 12, 340, 0x5a3a22), this.add.rectangle(W / 2, 560, 1000, 12, 0x5a3a22));
    hall.push(this.add.rectangle(W / 2, 290, 640, 100, 0x2e6fd1).setStrokeStyle(10, 0x1d4f9c));   // sign over the window
    hall.push(text(this, W / 2, 290, '✈️ ' + t('airport.sign'), 64));
    hall.push(this.add.image(250, 1000, 'suitcase').setOrigin(0.5, 1).setScale(1.4), this.add.image(420, 1010, 'suitcase').setOrigin(0.5, 1).setScale(1).setTint(0x7fc7ff));
    hall.push(this.add.image(W - 250, 1010, 'palm').setOrigin(0.5, 1).setScale(0.6));
    const seller = this.add.image(W / 2, 1000, 'ticket-seller').setOrigin(0.5, 1).setScale(1.4);
    hall.push(seller);
    this.tweens.add({ targets: seller, scaleY: 1.43, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    hall.push(this.add.rectangle(W / 2, 1090, 1100, 260, 0xd9a05b).setStrokeStyle(10, 0x5a3a22));
    hall.push(this.add.rectangle(W / 2, 985, 1140, 40, 0xb87c3f).setStrokeStyle(10, 0x5a3a22));
    hall.push(priceTag(this, W / 2, 1100, ticketPrice(profile.petOwned), 110));
    if (profile.petOwned) {
      const pet = this.add.image(W / 2 - 700, 1230, petTexture(profile.pet, profile.color)).setOrigin(0.5, 1).setScale(0.45);
      this.tweens.add({ targets: pet, y: pet.y - 20, duration: 400, yoyo: true, repeat: -1 });
      hall.push(pet, text(this, W / 2 - 700, 1280, t('airport.pet'), 48));
    }
    hall.push(tapButton(this, W / 2, 1400, t('airport.buy'), () => this.buy()));
    this.hall = this.add.container(0, 0, hall);
    hudTitle(this, t('airport.title'));
    this.wallet = coinCounter(this);
  }

  private buy(): void {
    if (this.buying) return;
    if (!pay(this, this.wallet, ticketPrice(profile.petOwned))) return;
    this.buying = true;
    sfx.ding();
    const ticket = text(this, W / 2, 960, '🎟️', 140).setDepth(20);
    this.tweens.add({ targets: ticket, y: 1300, scale: 1.4, duration: 600, ease: 'Back.out' });
    this.time.delayedCall(900, () => this.tweens.add({ targets: [this.hall, ticket], alpha: 0, duration: 400, onComplete: () => this.runway() }));
  }

  /** Outside: the plane stands on the runway and takes off. */
  private runway(): void {
    this.add.rectangle(0, 0, W, 1000, 0xbfe8ff).setOrigin(0).setDepth(0);
    this.add.image(W * 0.2, 330, 'cloud').setScale(1.4).setAlpha(0.9);
    this.add.image(W * 0.8, 240, 'cloud').setScale(1.1).setAlpha(0.9);
    this.add.rectangle(0, 1000, W, 536, 0x7d8794).setOrigin(0);
    for (let x = 80; x < W; x += 260) this.add.rectangle(x, 1230, 140, 18, 0xffffff).setOrigin(0, 0.5);
    const plane = this.add.image(W / 2, 900, 'plane').setScale(1.3).setDepth(2);
    this.time.delayedCall(500, () => sfx.whoosh());
    this.tweens.add({
      targets: plane, x: W + 500, y: 250, angle: -14, duration: 2200, delay: 500, ease: 'Quad.in',
      onComplete: () => this.fadeToScene('SeaIsland'),
    });
  }
}
