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
import { sylLabel } from '../../../schoolUtil';
import { WordCard } from '../../../WordCard';
import { CHAIN_LENGTH, buildChain, type Chain } from './wordChainLogic';

const BOX = 290;
const BOX_GAP = 40;
const TRAY_CARD = 380;

/** Grade 1 Slovene, the capstone of the syllable line: the first word of a chain is given; its last syllable pulses and
 *  the child picks, out of six pictures, the word that starts with it, until the five boxes are full. */
export class WordChain extends StageScene {
  private chain!: Chain;
  private step = 0;
  private misses = 0;
  private locked = false;
  private goal!: Counter;
  private tray: Phaser.GameObjects.GameObject[] = [];
  private need!: Phaser.GameObjects.Text;

  constructor() { super('WordChain'); }

  private boxX(i: number): number { return W / 2 + (i - (CHAIN_LENGTH - 1) / 2) * (BOX + BOX_GAP); }

  create(): void {
    this.chain = buildChain(grade1Words, Math.random);
    this.step = 0; this.misses = 0; this.locked = false; this.tray = [];
    this.backdrop(0xfff3d6);
    this.goal = counter(this, CHAIN_LENGTH - 1);
    hudTitle(this, t('school.chain.title'));
    for (let i = 0; i < CHAIN_LENGTH; i++) {
      this.add.rectangle(this.boxX(i), 440, BOX, BOX, 0xffffff, 0.5).setStrokeStyle(8, INK);
      if (i > 0) text(this, this.boxX(i) - (BOX + BOX_GAP) / 2, 440, '›', 90);
    }
    this.fill(0, this.chain.chain[0]);
    this.need = text(this, W / 2, 700, '', 150).setColor('#c0392b');
    this.tweens.add({ targets: this.need, scale: 1.12, duration: 500, yoyo: true, repeat: -1 });
    this.showStep();
  }

  private fill(box: number, w: { emoji: string; syl: string[]; word: string }): WordCard {
    const card = new WordCard(this, this.boxX(box), 440, BOX, w.emoji);
    card.showCaption(sylLabel(w));
    return card;
  }

  private showStep(): void {
    this.tray.forEach((o) => o.destroy());
    this.tray = [];
    this.locked = false;
    const s = this.chain.steps[this.step];
    this.need.setText(`${s.need.toUpperCase()} …`);
    s.tray.forEach((w, i) => {
      const card = new WordCard(this, W / 2 + ((i % 3) - 1) * (TRAY_CARD + 70), 1020 + Math.floor(i / 3) * (TRAY_CARD + 40), TRAY_CARD, w.emoji);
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
    card.showCaption(sylLabel(s.tray[i]));
    this.tweens.add({
      targets: card, x: this.boxX(this.step + 1), y: 440, scale: BOX / TRAY_CARD, duration: 450, ease: 'Sine.inOut',
      onComplete: () => {
        this.goal.add();
        this.step++;
        if (this.step >= CHAIN_LENGTH - 1) {
          this.need.setText('');
          const stars = starsFor(this.misses);
          this.time.delayedCall(500, () => this.win(stars, { pay: schoolCoins(stars) }));
        } else this.showStep();
      },
    });
    this.tray = this.tray.filter((o) => o !== card);
    this.tray.forEach((o) => o.destroy());
    this.tray = [];
    // the picked card stays in its box: it is not part of the tray any more
  }
}
