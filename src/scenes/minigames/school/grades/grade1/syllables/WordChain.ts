import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { INK } from '../../../../../../core/theme';
import { text } from '../../../../../../core/touch';
import { counter, hudTitle, type Counter } from '../../../../../../core/ui';
import { t } from '../../../../../../i18n';
import { grade1Words, type Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { WordCard } from '../../../WordCard';
import { VIEW, bonusCoins, longestChain, nextStep, startWords, viewStart, type ChainStep, type LinkBy } from './wordChainLogic';

const BOX = 290;
const BOX_GAP = 40;
const TRAY_CARD = 380;

/** Grade 1 Slovene, the word chain of the syllable course and of the letter course (`by`): the child picks the first word of a chain, then, out of six
 *  pictures each time, a word that starts with its last syllable (or letter), until the chain is complete. Several cards may be right:
 *  the one picked decides what the chain goes on with. Only the last few boxes are on screen; earlier ones slide out to the left. Pictures only: no words or syllables are written, so the child has
 *  to hear them. */
export class WordChain extends StageScene {
  private by: LinkBy = 'syllable';
  /** The planned chain: the pictures picked so far, then one way to finish it. */
  private path: Word[] = [];
  private current!: ChainStep;
  private step = 0;
  private misses = 0;
  private locked = false;
  private goal!: Counter;
  private title!: Phaser.GameObjects.Text;
  private tray: Phaser.GameObjects.GameObject[] = [];
  /** Each box of the chain with its arrow and picture, hidden while off screen. */
  private links: Phaser.GameObjects.Container[] = [];

  constructor() { super('WordChain'); }

  init(d: { by?: LinkBy } | undefined): void { this.by = d?.by ?? 'syllable'; }

  /** Where the `slot`th box on screen sits; a chain shorter than the screen is centred. */
  private slotX(slot: number): number {
    return W / 2 + (slot - (Math.min(VIEW, this.path.length) - 1) / 2) * (BOX + BOX_GAP);
  }

  private viewAt(filled: number): number { return viewStart(filled, this.path.length); }

  create(): void {
    this.backdrop(0xfff3d6);
    this.title = hudTitle(this, t('school.chain.first'));
    this.showTray(startWords(grade1Words, Math.random, this.by), (w) => this.start(w));
  }

  private showTray(words: Word[], onTap: (w: Word, i: number, card: WordCard) => void): void {
    this.tray.forEach((o) => o.destroy());
    this.tray = words.map((w, i) => {
      const card = new WordCard(this, W / 2 + ((i % 3) - 1) * (TRAY_CARD + 70), 880 + Math.floor(i / 3) * (TRAY_CARD + 40), TRAY_CARD, w.emoji);
      card.setInteractive().on('pointerdown', () => onTap(w, i, card));
      return card;
    });
  }

  /** The first word is chosen: lay out the boxes of its chain. */
  private start(word: Word): void {
    if (this.path.length || this.leaving) return;
    this.path = longestChain(grade1Words, word, Math.random, this.by);
    sfx.pop();
    this.title.setText(t('school.chain.title'));
    this.goal = counter(this, this.path.length - 1);
    this.path.forEach((_, i) => {
      const link = this.add.container(this.slotX(i), 440, [this.add.rectangle(0, 0, BOX, BOX, 0xffffff, 0.5).setStrokeStyle(8, INK)]);
      if (i > 0) link.add(text(this, -(BOX + BOX_GAP) / 2, 0, '›', 90));
      this.links.push(link.setVisible(i < VIEW));
    });
    this.fill(0, this.path[0]);
    this.showStep();
  }

  private fill(box: number, w: Word): void {
    this.links[box].add(new WordCard(this, 0, 0, BOX, w.emoji));
  }

  /** Slide the chain along so that the next empty box is on screen, then go on. */
  private slide(done: () => void): void {
    const from = this.viewAt(this.step);
    const to = this.viewAt(this.step + 1);
    if (from === to) { done(); return; }
    this.links.forEach((link, i) => {
      const stays = i >= to && i < to + VIEW;
      link.setVisible(i >= from && i < to + VIEW).setAlpha(i >= from && i < from + VIEW ? 1 : 0);
      this.tweens.add({
        targets: link, x: this.slotX(i - to), alpha: stays ? 1 : 0, duration: 350, ease: 'Sine.inOut',
        onComplete: () => link.setVisible(stays),
      });
    });
    this.time.delayedCall(350, done);
  }

  private showStep(): void {
    this.locked = false;
    this.current = nextStep(grade1Words, this.path, this.step + 1, Math.random, this.by);
    this.showTray(this.current.tray, (_, i, card) => this.pick(i, card));
  }

  private pick(i: number, card: WordCard): void {
    if (this.locked || this.leaving) return;
    const plan = this.current.plans[i];
    if (!plan) {
      this.misses++;
      sfx.boing();
      card.wrong();
      return;
    }
    this.locked = true;
    this.path = plan;
    sfx.ding();
    this.tweens.add({
      targets: card, x: this.slotX(this.step + 1 - this.viewAt(this.step + 1)), y: 440, scale: BOX / TRAY_CARD, duration: 450, ease: 'Sine.inOut',
      onComplete: () => {
        card.destroy();
        this.fill(this.step + 1, this.path[this.step + 1]);
        this.goal.add();
        this.step++;
        if (this.step >= this.path.length - 1) {
          const stars = starsFor(this.misses);
          this.time.delayedCall(500, () => this.win(stars, { pay: schoolCoins(stars) + bonusCoins(this.path.length) }));
        } else this.slide(() => this.showStep());
      },
    });
    // the picked card flies into its box, so it is not cleared with the rest of the tray
    this.tray.filter((o) => o !== card).forEach((o) => o.destroy());
    this.tray = [];
  }
}
