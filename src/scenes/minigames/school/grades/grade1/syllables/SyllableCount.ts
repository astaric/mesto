import Phaser from 'phaser';
import { W } from '../../../../../../core/layout';
import { StageScene } from '../../../../../../core/MiniGame';
import { sfx } from '../../../../../../core/sfx';
import { starsFor } from '../../../../../../core/stars';
import { INK } from '../../../../../../core/theme';
import { text } from '../../../../../../core/touch';
import { counter, guardedTap, hudTitle, type Counter } from '../../../../../../core/ui';
import { t } from '../../../../../../i18n';
import { grade1Words, type Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { schoolCoins } from '../../../curriculum';
import { sylLabel } from '../../../schoolUtil';
import { WordCard } from '../../../WordCard';
import { ROUNDS, buildClapRounds, buildDieRounds, type ClapRound, type CountMode, type DieRound } from './syllableCountLogic';

const CIRCLES = 5;
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
};

/** Grade 1 Slovene, syllables. `clap`: a picture, tap the clap button once per syllable and tick. `die`: a die with
 *  1 to 4 pips, tap the word (of three) with that many syllables. The syllables show after every answer. */
export class SyllableCount extends StageScene {
  private mode: CountMode = 'clap';
  private clapRounds: ClapRound[] = [];
  private dieRounds: DieRound[] = [];
  private round = 0;
  private misses = 0;
  private claps = 0;
  private locked = false;
  private goal!: Counter;
  private shown: Phaser.GameObjects.GameObject[] = [];
  private lamps: Phaser.GameObjects.Arc[] = [];

  constructor() { super('SyllableCount'); }

  init(d: { mode?: CountMode } | undefined): void { this.mode = d?.mode ?? 'clap'; }

  create(): void {
    this.round = 0; this.misses = 0; this.claps = 0; this.locked = false; this.shown = []; this.lamps = [];
    this.clapRounds = this.mode === 'clap' ? buildClapRounds(grade1Words, Math.random) : [];
    this.dieRounds = this.mode === 'die' ? buildDieRounds(grade1Words, Math.random) : [];
    this.backdrop(0xfff3d6);
    this.goal = counter(this, ROUNDS);
    hudTitle(this, t(this.mode === 'clap' ? 'school.clap.title' : 'school.die.title'));
    if (this.mode === 'clap') this.buildClapControls();
    this.showRound();
  }

  private showRound(): void {
    this.shown.forEach((o) => o.destroy());
    this.shown = [];
    this.locked = false;
    if (this.mode === 'clap') this.showClap(this.clapRounds[this.round]);
    else this.showDie(this.dieRounds[this.round]);
  }

  // ---- clap ----

  private buildClapControls(): void {
    const y = 1000;
    for (let i = 0; i < CIRCLES; i++) {
      this.lamps.push(this.add.circle(W / 2 + (i - (CIRCLES - 1) / 2) * 200, y, 80, 0xffffff).setStrokeStyle(10, INK));
    }
    const button = (x: number, glyph: string, fill: number, tap: () => void): void => {
      const bg = this.add.circle(0, 0, 130, fill).setStrokeStyle(10, INK);
      const c = this.add.container(x, 1290, [bg, text(this, 0, 0, glyph, 120)]).setSize(260, 260).setInteractive();
      c.on('pointerdown', guardedTap(this, tap));
    };
    button(W / 2 - 520, '↺', 0xdddddd, () => this.setClaps(0));
    button(W / 2, '👏', 0xffd23f, () => { if (!this.locked && this.claps < CIRCLES) { sfx.pop(); this.setClaps(this.claps + 1); } });
    button(W / 2 + 520, '✔', 0x7ee081, () => this.check());
  }

  private setClaps(n: number): void {
    if (this.locked) return;
    this.claps = n;
    this.lamps.forEach((l, i) => l.setFillStyle(i < n ? 0xffd23f : 0xffffff));
    if (n > 0) this.tweens.add({ targets: this.lamps[n - 1], scale: 1.25, duration: 100, yoyo: true });
  }

  private showClap(r: ClapRound): void {
    this.setClaps(0);
    const card = new WordCard(this, W / 2, 620, 520, r.word.emoji);
    this.shown.push(card);
    this.tweens.add({ targets: card, scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.out' });
  }

  private check(): void {
    if (this.locked || this.leaving || this.mode !== 'clap') return;
    const r = this.clapRounds[this.round];
    if (this.claps === r.count) {
      this.locked = true;
      sfx.ding();
      const card = this.shown[0] as WordCard;
      card.right();
      this.reveal(card, r.word);
    } else {
      this.misses++;
      sfx.boing();
      this.tweens.add({ targets: this.lamps, y: this.lamps[0].y + 14, duration: 50, yoyo: true, repeat: 3 });
      this.setClaps(0);
    }
  }

  /** Show `JA - BOL - KO` under the card and move on shortly. */
  private reveal(card: WordCard, w: Word): void {
    card.showCaption(sylLabel(w));
    this.goal.add();
    this.time.delayedCall(1500, () => this.next());
  }

  // ---- die ----

  private showDie(r: DieRound): void {
    const side = 340;
    const die = this.add.container(W / 2, 520, [this.add.rectangle(0, 0, side, side, 0xffffff).setStrokeStyle(12, INK)]);
    for (const [px, py] of PIPS[r.die]) die.add(this.add.circle(px * 95, py * 95, 38, INK));
    this.shown.push(die);
    this.tweens.add({ targets: die, angle: { from: -40, to: 0 }, scale: { from: 0.6, to: 1 }, duration: 350, ease: 'Back.out' });
    r.options.forEach((o, i) => {
      const card = new WordCard(this, W / 2 + (i - 1) * 560, 1130, 500, o.emoji);
      card.setInteractive().on('pointerdown', () => this.pickDie(i, card));
      this.shown.push(card);
    });
  }

  private pickDie(i: number, card: WordCard): void {
    if (this.locked || this.leaving || this.mode !== 'die') return;
    const r = this.dieRounds[this.round];
    if (i === r.answer) {
      this.locked = true;
      sfx.ding();
      card.right();
      this.reveal(card, r.options[i]);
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
