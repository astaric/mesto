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
import { WordCard } from '../../../WordCard';
import { BONUS_COINS, CHAIN_LENGTH, VIEW,buildChain, viewStart, type Chain } from './wordChainLogic';

const BOX = 290;
const BOX_GAP = 40;
const TRAY_CARD = 380;

/** Grade 1 Slovene, the capstone of the syllable line: the first word of a chain is given; the child picks, out of
 *  six pictures, the word that starts with its last syllable, until the chain is complete. Only the last few boxes are
 *  on screen; earlier ones slide out to the left. Pictures only: no words or syllables are written, so the child has to
 *  hear them. */
export class WordChain extends StageScene {
  private chain!: Chain;
  private step = 0;
  private misses = 0;
  private locked = false;
  private goal!: Counter;
  private tray: Phaser.GameObjects.GameObject[] = [];
  /** Each box of the chain with its arrow and picture, hidden while off screen. */
  private links: Phaser.GameObjects.Container[] = [];

  constructor() { super('WordChain'); }

  /** Where the `slot`th box on screen sits. */
  private slotX(slot: number): number { return W / 2 + (slot - (VIEW - 1) / 2) * (BOX + BOX_GAP); }

  create(): void {
    this.chain = buildChain(grade1Words, Math.random);
    this.backdrop(0xfff3d6);
    this.goal = counter(this, CHAIN_LENGTH - 1);
    hudTitle(this, t('school.chain.title'));
    for (let i = 0; i < CHAIN_LENGTH; i++) {
      const link = this.add.container(this.slotX(i), 440, [this.add.rectangle(0, 0, BOX, BOX, 0xffffff, 0.5).setStrokeStyle(8, INK)]);
      if (i > 0) link.add(text(this, -(BOX + BOX_GAP) / 2, 0, '›', 90));
      this.links.push(link.setVisible(i < VIEW));
    }
    this.fill(0, this.chain.chain[0]);
    this.showStep();
  }

  private fill(box: number, w: { emoji: string }): void {
    this.links[box].add(new WordCard(this, 0, 0, BOX, w.emoji));
  }

  /** Slide the chain along so that the next empty box is on screen, then go on. */
  private slide(done: () => void): void {
    const from = viewStart(this.step);
    const to = viewStart(this.step + 1);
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
    this.tray.forEach((o) => o.destroy());
    this.tray = [];
    this.locked = false;
    const s = this.chain.steps[this.step];
    s.tray.forEach((w, i) => {
      const card = new WordCard(this, W / 2 + ((i % 3) - 1) * (TRAY_CARD + 70), 880 + Math.floor(i / 3) * (TRAY_CARD + 40), TRAY_CARD, w.emoji);
      card.setInteractive().on('pointerdown', () => this.pick(i, card));
      this.tray.push(card);
    });
  }

  private pick(i: number, card: WordCard): void {
    if (this.locked || this.leaving) return;
    const s = this.chain.steps[this.step];
    if (i !== s.answer) {
      this.misses++;
      sfx.boing();
      card.wrong();
      return;
    }
    this.locked = true;
    sfx.ding();
    this.tweens.add({
      targets: card, x: this.slotX(this.step + 1 - viewStart(this.step + 1)), y: 440, scale: BOX / TRAY_CARD, duration: 450, ease: 'Sine.inOut',
      onComplete: () => {
        card.destroy();
        this.fill(this.step + 1, this.chain.chain[this.step + 1]);
        this.goal.add();
        this.step++;
        if (this.step >= CHAIN_LENGTH - 1) {
          const stars = starsFor(this.misses);
          this.time.delayedCall(500, () => this.win(stars, { pay: schoolCoins(stars) + BONUS_COINS }));
        } else this.slide(() => this.showStep());
      },
    });
    // the picked card flies into its box, so it is not cleared with the rest of the tray
    this.tray.filter((o) => o !== card).forEach((o) => o.destroy());
    this.tray = [];
  }
}
