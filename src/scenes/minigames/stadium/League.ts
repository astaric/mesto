import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { footballSave, saveFootball } from '../../../core/footballSave';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { coinCounter, guardedTap, outlined, pay, priceTag, type CoinCounter } from '../../../core/ui';
import { t } from '../../../i18n';
import { CLUBS, FOOTBALLERS, isOpen } from './leagueData';

const CARD_W = 340;
const dots = (icon: string, factor: number): string => icon.repeat(factor >= 1.35 ? 3 : factor >= 1.15 ? 2 : 1);

/** The champions' league: the clubs to play, one after the other, and the players on sale. */
export class League extends StageScene {
  private wallet!: CoinCounter;

  constructor() { super('League'); }

  create(): void {
    this.backdrop(0x24366b);
    this.wallet = coinCounter(this);
    outlined(text(this, W / 2, 110, t('league.title'), 100), '#ffd23f');
    CLUBS.forEach((_, i) => this.addClub(i + 1, W / 2 + (i - 2) * 390, 360));
    outlined(text(this, W / 2, 620, t('league.shop'), 70));
    FOOTBALLERS.forEach((_, i) => this.addPlayer(i, W / 2 + (i % 5 - 2) * 390, 880 + Math.floor(i / 5) * 420));
  }

  private addClub(level: number, x: number, y: number): void {
    const club = CLUBS[level - 1];
    const open = isOpen(level, footballSave.beaten);
    const bg = this.add.rectangle(0, 0, CARD_W, 340, open ? 0xfff6e0 : 0x8b8fa3).setStrokeStyle(10, INK);
    const mark = text(this, 0, -90, footballSave.beaten >= level ? '🏆' : open ? '⚽' : '🔒', 100);
    const name = text(this, 0, 25, t(`club.${club.id}`), 52);
    const strength = text(this, 0, 100, '⭐'.repeat(level), 46);
    const card = this.add.container(x, y, [bg, mark, name, strength]).setSize(CARD_W, 340);
    if (!open) return;
    card.setInteractive().on('pointerdown', guardedTap(this, () => {
      sfx.whistle();
      this.fadeToScene('Football', { level });
    }));
  }

  private addPlayer(i: number, x: number, y: number): void {
    const f = FOOTBALLERS[i];
    const owned = footballSave.owned.includes(f.id);
    const bg = this.add.rectangle(0, 0, CARD_W, 390, owned ? 0xdcf5d0 : 0xffffff).setStrokeStyle(10, INK);
    const disc = this.add.circle(0, -105, f.r, 0xe8453c).setStrokeStyle(8, INK);
    const name = text(this, 0, -5, t(`footballer.${f.id}`), 50);
    const skill = text(this, 0, 62, `${dots('⚡', f.speed)} ${dots('💥', f.power)}`, 38);
    const price = owned ? text(this, 0, 140, '✔', 80) : priceTag(this, 0, 140, f.price, 70);
    const card = this.add.container(x, y, [bg, disc, name, skill, price]).setSize(CARD_W, 390);
    if (owned) return;
    card.setInteractive().on('pointerdown', () => {
      if (footballSave.owned.includes(f.id)) return;
      if (!pay(this, this.wallet, f.price)) return;
      sfx.coin();
      footballSave.owned.push(f.id);
      saveFootball();
      this.scene.restart();
    });
  }
}
