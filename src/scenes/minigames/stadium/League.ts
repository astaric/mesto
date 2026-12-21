import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { visit } from '../../../core/nav';
import { footballSave, saveFootball } from './footballSave';
import type { LeagueSave } from './leagueSave';
import type { SceneKey } from '../../../core/names';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { circleButton, coinCounter, guardedTap, outlined, pay, priceTag, type CoinCounter } from '../../../core/ui';
import { t } from '../../../i18n';
import { modeButton } from './sport';
import { CLUBS, FOOTBALLERS, PER_PAGE, PER_ROW, isOpen } from './leagueData';

const CARD_W = 300;
const STEP = 350; // from card to card

interface Pages { clubs?: number; players?: number }
const dots = (icon: string, factor: number): string => icon.repeat(factor >= 1.35 ? 3 : factor >= 1.15 ? 2 : 1);

/** What tells one sport's league from another. */
export interface LeagueSpec {
  match: SceneKey; // the scene that plays a match, started with `{ level }`
  icon: string; // on the card of a club that can be played
  save: LeagueSave;
  persist: () => void;
  /** The picture of a player of size `r` on their card. */
  face: (scene: Phaser.Scene, r: number) => Phaser.GameObjects.GameObject;
}

/** The champions' league: the clubs to play, one after the other, and the players on sale. */
export class League extends StageScene {
  private wallet!: CoinCounter;

  constructor(key: SceneKey = 'League', private readonly spec: LeagueSpec = {
    match: 'Football', icon: '⚽', save: footballSave, persist: saveFootball,
    face: (scene, r) => scene.add.circle(0, -105, r, 0xe8453c).setStrokeStyle(8, INK),
  }) { super(key); }

  private pages: Required<Pages> = { clubs: 0, players: 0 };

  /** A menu: the matches are what is played. */
  protected override startsPlay(): boolean { return false; }

  /** Which page of clubs and of players to show; by default the clubs page with the next one to beat. */
  init(data: Pages): void {
    const next = Math.min(this.spec.save.beaten, CLUBS.length - 1);
    this.pages = { clubs: data.clubs ?? Math.floor(next / PER_ROW), players: data.players ?? 0 };
  }

  create(): void {
    this.backdrop(0x24366b);
    this.wallet = coinCounter(this);
    outlined(text(this, W / 2, 110, t('league.title'), 100), '#ffd23f');
    // one or two children (football only)
    if (this.spec.match === 'Football') modeButton(this, 340, 110);
    const x = (i: number): number => W / 2 + (i % PER_ROW - 2) * STEP;
    const first = this.pages.clubs * PER_ROW;
    CLUBS.slice(first, first + PER_ROW).forEach((_, i) => this.addClub(first + i + 1, x(i), 360));
    this.arrows('clubs', Math.ceil(CLUBS.length / PER_ROW), 360, 80);
    const pages = Math.ceil(FOOTBALLERS.length / PER_PAGE);
    outlined(text(this, W / 2, 620, `${t('league.shop')}  ${this.pages.players + 1} / ${pages}`, 70));
    const from = this.pages.players * PER_PAGE;
    FOOTBALLERS.slice(from, from + PER_PAGE).forEach((_, i) => this.addPlayer(from + i, x(i), 880 + Math.floor(i / PER_ROW) * 420));
    this.arrows('players', pages, 1090, 80);
  }

  /** ◀ ▶ at the two sides, only where there is a page to go to. */
  private arrows(which: keyof Pages, pages: number, y: number, inset: number): void {
    const to = (page: number): void => { this.reopen({ ...this.pages, [which]: page }); };
    const page = this.pages[which];
    if (page > 0) circleButton(this, '◀', () => to(page - 1), { x: inset, y });
    if (page < pages - 1) circleButton(this, '▶', () => to(page + 1), { x: W - inset, y });
  }

  private addClub(level: number, x: number, y: number): void {
    const club = CLUBS[level - 1];
    const open = isOpen(level, this.spec.save.beaten);
    const bg = this.add.rectangle(0, 0, CARD_W, 340, open ? 0xfff6e0 : 0x8b8fa3).setStrokeStyle(10, INK);
    const mark = text(this, 0, -90, this.spec.save.beaten >= level ? '🏆' : open ? this.spec.icon : '🔒', 100);
    const name = text(this, 0, 25, t(`club.${club.id}`), 52);
    const strength = text(this, 0, 100, `⭐ ${level}`, 46);
    const card = this.add.container(x, y, [bg, mark, name, strength]).setSize(CARD_W, 340);
    if (!open) return;
    card.setInteractive().on('pointerdown', guardedTap(this, () => {
      sfx.whistle();
      this.openGame(() => {
        visit({ back: { scene: this.sys.settings.key as SceneKey } });
        return { scene: this.spec.match, data: { level } };
      });
    }));
  }

  private addPlayer(i: number, x: number, y: number): void {
    const f = FOOTBALLERS[i];
    const owned = this.spec.save.owned.includes(f.id);
    const bg = this.add.rectangle(0, 0, CARD_W, 390, owned ? 0xdcf5d0 : 0xffffff).setStrokeStyle(10, INK);
    const face = this.spec.face(this, f.r);
    const name = text(this, 0, -5, t(`footballer.${f.id}`), 50);
    const skill = text(this, 0, 62, `${dots('⚡', f.speed)} ${dots('💥', f.power)}`, 38);
    const price = owned ? text(this, 0, 140, '✔', 80) : priceTag(this, 0, 140, f.price, 70);
    const card = this.add.container(x, y, [bg, face, name, skill, price]).setSize(CARD_W, 390);
    if (owned) return;
    card.setInteractive().on('pointerdown', () => {
      if (this.spec.save.owned.includes(f.id)) return;
      if (!pay(this, this.wallet, f.price)) return;
      sfx.coin();
      this.spec.save.owned.push(f.id);
      this.spec.persist();
      this.reopen(this.pages);
    });
  }
}
