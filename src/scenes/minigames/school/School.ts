import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { GameScene } from '../../../core/GameScene';
import { sfx } from '../../../core/sfx';
import { enterStage, hubScene, leaveSeries, starsEarned, type Stage } from '../../../core/stages';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { circleButton, guardedTap, starRow } from '../../../core/ui';
import { t, type Key } from '../../../i18n';
import { MAX_COINS, grades, schoolNav } from './curriculum';

const CARD_W = 560;
const CARD_H = 470;
const ROW_Y = 520;
const COLORS = [0xdcf5d0, 0xd9f2ff, 0xffe1c4, 0xe8f6ff, 0xffe9a8, 0xffe0e0];

interface Card { label: Key; icon: string; stars?: number; onTap: () => void }

/** The school's lobby: first the grade, then the course, then the exercises of that course (any, as often as you like).
 *  Where you are is kept in `schoolNav`, so an exercise comes back to its own list. ◀ goes one step up, out of the
 *  grade list to the town. */
export class School extends GameScene {
  constructor() { super('School'); }

  create(): void {
    this.fadeInScene(0xfff3d6);
    const grade = grades.find((g) => g.id === schoolNav.grade);
    const course = grade?.courses.find((c) => c.id === schoolNav.course);
    const title: Key = course ? course.label : grade ? 'school.pickCourse' : 'school.pickGrade';
    text(this, W / 2, 140, t(title), 110);
    circleButton(this, '◀', () => this.back());

    let cards: Card[];
    if (course) {
      cards = course.exercises.map((st) => ({ label: st.label, icon: st.icon, stars: starsEarned('school', st.id), onTap: () => this.play(st) }));
      text(this, W / 2, 1440, t('school.reward', { n: MAX_COINS }), 56);
    } else if (grade) {
      cards = grade.courses.map((c) => ({ label: c.label, icon: c.icon, onTap: () => this.go({ course: c.id }) }));
    } else {
      cards = grades.map((g) => ({ label: g.label, icon: 'school-icon', onTap: () => this.go({ grade: g.id }) }));
    }
    cards.forEach((c, i) => {
      const row = Math.floor(i / 3), inRow = Math.min(3, cards.length - row * 3);
      this.addCard(c, i, W / 2 + ((i % 3) - (inRow - 1) / 2) * (CARD_W + 80), ROW_Y + row * (CARD_H + 50));
    });
  }

  private go(to: { grade?: string; course?: string }): void {
    if (this.leaving) return;
    if (to.grade) schoolNav.grade = to.grade;
    if (to.course) schoolNav.course = to.course;
    this.fadeToScene('School');
  }

  private play(stage: Stage): void {
    if (this.leaving) return;
    const to = enterStage(stage);
    this.fadeToScene(to.scene, to.data);
  }

  private back(): void {
    if (this.leaving) return;
    if (schoolNav.course) { schoolNav.course = null; this.fadeToScene('School'); return; }
    if (schoolNav.grade) { schoolNav.grade = null; this.fadeToScene('School'); return; }
    leaveSeries('school');
    this.fadeToScene(hubScene());
  }

  private addCard(c: Card, i: number, x: number, y: number): void {
    const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, COLORS[i % COLORS.length]).setStrokeStyle(10, INK);
    const icon = this.add.image(0, -40, c.icon);
    icon.setScale(230 / Math.max(icon.width, icon.height));
    const label = text(this, 0, CARD_H / 2 - 60, t(c.label), 60);
    if (label.width > CARD_W - 40) label.setScale((CARD_W - 40) / label.width); // long names shrink to fit the card
    const parts: Phaser.GameObjects.GameObject[] = [bg, icon, label];
    if (c.stars !== undefined) parts.push(...starRow(this, 0, -CARD_H / 2 + 60, c.stars, 0.4));
    const card = this.add.container(x, y, parts).setSize(CARD_W, CARD_H).setInteractive();
    this.tweens.add({ targets: icon, y: -60, duration: 600 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    card.on('pointerdown', guardedTap(this, () => { sfx.whoosh(); c.onTap(); }));
  }
}
