import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { counter, hudTitle, type Counter } from '../../../../../../core/ui';
import { t } from '../../../../../../i18n';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { type Part } from '../../../schoolUtil';
import { CARD_FILL, WordCard } from '../../../WordCard';
import { ROUNDS, buildMatchRounds, type MatchRound } from './syllableMatchLogic';

const CARD = 400;
const CARD_PICKED = 0xffe28a;

/** Grade 1 Slovene: six pictures, two of whose words start (`start`) or end (`end`) with the same syllable; the child
 *  finds the pair. Pictures only: no syllable or word is written, so the child has to hear them. */
export class SyllableMatch extends StageScene {
  private part: Part = 'start';
  private rounds: MatchRound[] = [];
  private round = 0;
  private misses = 0;
  private picked: { i: number; card: WordCard } | null = null;
  private locked = false;
  private goal!: Counter;
  private shown: Phaser.GameObjects.GameObject[] = [];

  constructor() { super('SyllableMatch'); }

  init(d: { part?: Part } | undefined): void { this.part = d?.part ?? 'start'; }

  create(): void {
    this.rounds = buildMatchRounds(grade1Words, this.part, Math.random);
    this.backdrop(0xfff3d6);
    this.goal = counter(this, ROUNDS);
    hudTitle(this, t(this.part === 'start' ? 'school.sameStart.title' : 'school.sameEnd.title'));
    this.showRound();
  }

  private showRound(): void {
    this.shown.forEach((o) => o.destroy());
    this.shown = [];
    this.picked = null;
    this.locked = false;
    this.rounds[this.round].cards.forEach((w, i) => {
      const card = new WordCard(this, W / 2 + ((i % 3) - 1) * (CARD + 80), 640 + Math.floor(i / 3) * (CARD + 80), CARD, w.emoji);
      card.setInteractive().on('pointerdown', () => this.pick(i, card));
      this.shown.push(card);
    });
  }

  /** The first tap only marks a picture; the second one judges the pair. */
  private pick(i: number, card: WordCard): void {
    if (this.locked || this.leaving) return;
    const first = this.picked;
    if (!first) {
      sfx.pop();
      this.picked = { i, card };
      card.paint(CARD_PICKED);
      return;
    }
    this.picked = null;
    if (first.i === i) { card.paint(CARD_FILL); return; }
    this.locked = true;
    const { answers } = this.rounds[this.round];
    if (answers.includes(first.i) && answers.includes(i)) {
      sfx.ding();
      first.card.right();
      card.right();
      this.goal.add();
      this.time.delayedCall(1300, () => this.next());
    } else {
      this.misses++;
      sfx.boing();
      first.card.wrong();
      card.wrong();
      this.time.delayedCall(500, () => { this.locked = false; });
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
