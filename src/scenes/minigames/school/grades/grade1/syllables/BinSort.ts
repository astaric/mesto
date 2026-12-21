import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { draggable } from '../../../../../../core/drag';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { INK } from '../../../../../../core/theme';
import { text } from '../../../../../../core/touch';
import { counter, hudTitle, type Counter } from '../../../../../../core/ui';
import { t } from '../../../../../../i18n';
import { grade1Forms, grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { CARD_FILL, WordCard } from '../../../WordCard';
import { SORT_ROUNDS, buildSortCards, dropBin, type SortCard, type SortKind } from './binSortLogic';

const CARD_Y = 640;

interface Bin { glyph: string; label: string; fill: number }

/** Grade 1 Slovene: sort one picture after another into one of two bins. `length`: a long word (3+ syllables) or a
 *  short one (1); `formal`: a person you address formally (vikaš) or informally (tikaš). */
export class BinSort extends StageScene {
  private kind: SortKind = 'length';
  private cards: SortCard[] = [];
  private round = 0;
  private misses = 0;
  private locked = false;
  private goal!: Counter;
  private card?: WordCard;
  private bins: Phaser.GameObjects.Container[] = [];

  constructor() { super('BinSort'); }

  init(d: { kind?: SortKind } | undefined): void { this.kind = d?.kind ?? 'length'; }

  create(): void {
    this.cards = buildSortCards(this.kind, grade1Words, Math.random);
    this.backdrop(0xfff3d6);
    this.goal = counter(this, SORT_ROUNDS);
    hudTitle(this, t(this.kind === 'length' ? 'school.length.title' : 'school.formal.title'));
    const bins: [Bin, Bin] = this.kind === 'length'
      ? [{ glyph: '🐛', label: t('school.bin.long'), fill: 0x9be07e }, { glyph: '🐜', label: t('school.bin.short'), fill: 0xf3c06a }]
      : [{ glyph: '🎩', label: grade1Forms.formal, fill: 0xf08a80 }, { glyph: '🤝', label: grade1Forms.informal, fill: 0x7ee081 }];
    bins.forEach((b, i) => this.makeBin(i as 0 | 1, b));
    this.showCard();
  }

  private makeBin(answer: 0 | 1, b: Bin): void {
    const bg = this.add.rectangle(0, 0, 800, 380, b.fill).setStrokeStyle(12, INK);
    const c = this.add.container(W / 2 + (answer === 0 ? -430 : 430), 1230, [bg, text(this, 0, -80, b.glyph, 150), text(this, 0, 90, b.label, 100)])
      .setSize(800, 380).setInteractive();
    c.on('pointerdown', () => this.pick(answer, c));
    this.bins[answer] = c;
  }

  /** The long/short picture can also be dragged onto a bin; anywhere else, or the wrong bin, it goes back. */
  private letDrag(card: WordCard): void {
    draggable(card, () => {
      if (this.locked || this.leaving) return;
      const answer = dropBin(card.x - W / 2, card.y);
      const right = answer === this.cards[this.round].answer;
      if (answer !== null && right) { this.pick(answer, this.bins[answer]); return; }
      this.tweens.add({
        targets: card, x: W / 2, y: CARD_Y, duration: 250, ease: 'Back.out',
        onComplete: () => { if (answer !== null) this.pick(answer, this.bins[answer]); },
      });
    });
    // A wobble or a way back still running would pull the card from under the finger.
    card.on('dragstart', () => { this.tweens.killTweensOf(card); card.setScale(1).paint(CARD_FILL); });
  }

  private showCard(): void {
    this.card?.destroy();
    this.locked = false;
    const c = this.cards[this.round];
    this.card = new WordCard(this, W / 2, CARD_Y, 520, c.emoji);
    if (this.kind === 'formal') this.card.showCaption(c.word.toUpperCase());
    else this.letDrag(this.card);
    this.tweens.add({ targets: this.card, scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.out' });
  }

  private pick(answer: 0 | 1, bin: Phaser.GameObjects.Container): void {
    if (this.locked || this.leaving || !this.card) return;
    const c = this.cards[this.round];
    if (answer === c.answer) {
      this.locked = true;
      this.card.disableInteractive();
      sfx.ding();
      this.card.right();
      this.card.showCaption(c.syl ? c.syl.join(' - ').toUpperCase() : c.word.toUpperCase());
      this.goal.add();
      this.time.delayedCall(c.syl ? 1300 : 900, () => this.next());
    } else {
      this.misses++;
      sfx.boing();
      this.card.wrong();
      this.tweens.add({ targets: bin, angle: 3, duration: 60, yoyo: true, repeat: 2, onComplete: () => bin.setAngle(0) });
    }
  }

  private next(): void {
    this.round++;
    if (this.round >= SORT_ROUNDS) {
      const stars = starsFor(this.misses);
      this.win(stars, { pay: schoolCoins(stars) });
    } else this.showCard();
  }
}
