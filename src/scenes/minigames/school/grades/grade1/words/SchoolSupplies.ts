import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { text } from '../../../../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../../../../core/ui';
import { t } from '../../../../../../i18n';
import { grade1Supplies } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { WordCard } from '../../../WordCard';
import { ROUNDS, buildSupplyRounds, type SupplyRound } from './suppliesLogic';

const CARD = 420;

/** Grade 1 Slovene, words: the board names a school thing, the shelf shows all of them; tap the one named. */
export class SchoolSupplies extends StageScene {
  private rounds: SupplyRound[] = [];
  private round = 0;
  private misses = 0;
  private locked = false;
  private goal!: Counter;
  private shown: Phaser.GameObjects.GameObject[] = [];

  constructor() { super('SchoolSupplies'); }

  create(): void {
    this.rounds = buildSupplyRounds(grade1Supplies, Math.random);
    this.round = 0; this.misses = 0; this.locked = false; this.shown = [];
    this.backdrop(0xfff3d6);
    this.goal = counter(this, ROUNDS);
    hudTitle(this, t('school.supplies.title'));
    this.showRound();
  }

  private showRound(): void {
    this.shown.forEach((o) => o.destroy());
    this.shown = [];
    this.locked = false;
    const r = this.rounds[this.round];
    const board = this.add.rectangle(W / 2, 430, 1100, 220, 0x2f6b4f).setStrokeStyle(16, 0x8a5a2b);
    const label = outlined(text(this, W / 2, 430, r.target.word.toUpperCase(), 140), '#ffffff', 0);
    this.shown.push(board, label);
    this.tweens.add({ targets: [board, label], scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.out' });
    r.shelf.forEach((th, i) => {
      const card = new WordCard(this, W / 2 + ((i % 3) - 1) * (CARD + 80), 880 + Math.floor(i / 3) * (CARD + 60), CARD, th.emoji);
      card.setInteractive().on('pointerdown', () => this.pick(th === r.target, card));
      this.shown.push(card);
    });
  }

  private pick(right: boolean, card: WordCard): void {
    if (this.locked || this.leaving) return;
    if (right) {
      this.locked = true;
      sfx.ding();
      card.right();
      this.goal.add();
      this.time.delayedCall(900, () => this.next());
    } else {
      this.misses++;
      sfx.boing();
      card.wrong();
    }
  }

  private next(): void {
    this.round++;
    if (this.round >= ROUNDS) {
      const stars = starsFor(this.misses);
      this.win(stars, { pay: schoolCoins(stars) });
    } else this.showRound();
  }
}
