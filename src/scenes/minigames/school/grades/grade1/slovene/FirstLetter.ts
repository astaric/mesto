import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { INK } from '../../../../../../core/theme';
import { text } from '../../../../../../core/touch';
import { counter, hudTitle, type Counter } from '../../../../../../core/ui';
import { t } from '../../../../../../i18n';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { ROUNDS, buildRounds, type Round } from './firstLetterLogic';

const CARD = 500;
const CARD_Y = 1090;
const GAP = 80;

/** Grade 1 Slovene: a letter on the board and three pictures; tap the one whose word starts with it. The words are
 *  always Slovene (lesson material, not translated); the instruction is. */
export class FirstLetter extends StageScene {
  private rounds: Round[] = [];
  private round = 0;
  private misses = 0;
  private locked = false;
  private goal!: Counter;
  private shown: Phaser.GameObjects.GameObject[] = [];

  constructor() { super('FirstLetter'); }

  create(): void {
    this.rounds = buildRounds(grade1Words, ROUNDS, Math.random);
    this.round = 0; this.misses = 0; this.locked = false; this.shown = [];
    this.backdrop(0xfff3d6);
    this.goal = counter(this, ROUNDS);
    hudTitle(this, t('school.firstLetter.title'));
    this.showRound();
  }

  private showRound(): void {
    this.shown.forEach((o) => o.destroy());
    this.shown = [];
    const r = this.rounds[this.round];
    const board = this.add.rectangle(W / 2, 560, 620, 520, 0x2f6b4f).setStrokeStyle(16, 0x8a5a2b);
    const letter = text(this, W / 2, 560, `${r.letter} ${r.letter.toLowerCase()}`, 340).setColor('#ffffff');
    this.shown.push(board, letter);
    this.tweens.add({ targets: [board, letter], scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.out' });

    r.options.forEach((o, i) => {
      const x = W / 2 + (i - 1) * (CARD + GAP);
      const bg = this.add.rectangle(0, 0, CARD, CARD, 0xffffff).setStrokeStyle(10, INK);
      const emoji = text(this, 0, 0, o.emoji, 280);
      const word = text(this, 0, CARD / 2 - 60, o.word, 70).setVisible(false);
      const card = this.add.container(x, CARD_Y, [bg, emoji, word]).setSize(CARD, CARD).setInteractive();
      card.on('pointerdown', () => this.pick(i, bg, word, card));
      this.shown.push(card);
    });
  }

  private pick(i: number, bg: Phaser.GameObjects.Rectangle, word: Phaser.GameObjects.Text, card: Phaser.GameObjects.Container): void {
    if (this.locked || this.leaving) return;
    if (i === this.rounds[this.round].answer) {
      this.locked = true;
      sfx.ding();
      bg.setFillStyle(0xb8f0b0);
      word.setVisible(true);
      this.tweens.add({ targets: card, scale: 1.1, duration: 150, yoyo: true });
      this.goal.add();
      this.time.delayedCall(900, () => this.next());
    } else {
      this.misses++;
      sfx.boing();
      bg.setFillStyle(0xffb8b8);
      this.tweens.add({ targets: card, x: card.x + 18, duration: 50, yoyo: true, repeat: 3, onComplete: () => bg.setFillStyle(0xffffff) });
    }
  }

  private next(): void {
    this.round++;
    if (this.round >= ROUNDS) {
      const stars = starsFor(this.misses);
      this.win(stars, { pay: schoolCoins(stars) });
    } else {
      this.locked = false;
      this.showRound();
    }
  }
}
