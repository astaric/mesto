import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { counter, hudTitle, outlined, type Counter } from '../../../../../../core/ui';
import { text } from '../../../../../../core/touch';
import { t } from '../../../../../../i18n';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { sylLabel, type Part } from '../../../schoolUtil';
import { WordCard } from '../../../WordCard';
import { ROUNDS, buildMatchRounds, type MatchRound } from './syllableMatchLogic';

const CARD = 400;

/** Grade 1 Slovene: a syllable on the board and six pictures; tap both pictures whose word starts (`start`) or ends
 *  (`end`) with it. A found word shows its syllables. */
export class SyllableMatch extends StageScene {
  private part: Part = 'start';
  private rounds: MatchRound[] = [];
  private round = 0;
  private misses = 0;
  private found = new Set<number>();
  private locked = false;
  private goal!: Counter;
  private shown: Phaser.GameObjects.GameObject[] = [];

  constructor() { super('SyllableMatch'); }

  init(d: { part?: Part } | undefined): void { this.part = d?.part ?? 'start'; }

  create(): void {
    this.rounds = buildMatchRounds(grade1Words, this.part, Math.random);
    this.round = 0; this.misses = 0; this.locked = false; this.shown = []; this.found = new Set();
    this.backdrop(0xfff3d6);
    this.goal = counter(this, ROUNDS);
    hudTitle(this, t(this.part === 'start' ? 'school.sameStart.title' : 'school.sameEnd.title'));
    this.showRound();
  }

  private showRound(): void {
    this.shown.forEach((o) => o.destroy());
    this.shown = [];
    this.found = new Set();
    this.locked = false;
    const r = this.rounds[this.round];
    const syl = r.target.toUpperCase();
    const board = this.add.rectangle(W / 2, 410, 700, 260, 0x2f6b4f).setStrokeStyle(16, 0x8a5a2b);
    const label = outlined(text(this, W / 2, 410, this.part === 'start' ? `${syl} …` : `… ${syl}`, 200), '#ffffff', 0).setColor('#ffffff');
    this.shown.push(board, label);
    this.tweens.add({ targets: [board, label], scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.out' });
    r.cards.forEach((w, i) => {
      const card = new WordCard(this, W / 2 + ((i % 3) - 1) * (CARD + 80), 880 + Math.floor(i / 3) * (CARD + 60), CARD, w.emoji);
      card.setInteractive().on('pointerdown', () => this.pick(i, card));
      this.shown.push(card);
    });
  }

  private pick(i: number, card: WordCard): void {
    if (this.locked || this.leaving || this.found.has(i)) return;
    const r = this.rounds[this.round];
    if (r.answers.includes(i)) {
      sfx.ding();
      this.found.add(i);
      card.right();
      card.showCaption(sylLabel(r.cards[i]));
      if (this.found.size === r.answers.length) {
        this.locked = true;
        this.goal.add();
        this.time.delayedCall(1300, () => this.next());
      }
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
