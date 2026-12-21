import { W } from '../core/layout';
import { groups, openFromMap, starsEarned, type GroupId } from '../core/stages';
import { sfx } from '../core/sfx';
import { text, tapButton } from '../core/touch';
import { GameScene } from '../core/GameScene';
import { circleButton, starRow } from '../core/ui';
import { t } from '../i18n';

/** The stages of a group played in order: what is done, and "Go!" for the next one. */
export class StageMap extends GameScene {
  constructor() { super('StageMap'); }

  private group: GroupId = 'food';
  private done = 0;

  init(data: { group?: GroupId; done?: number }): void {
    this.group = data.group ?? this.group;
    this.done = data.done ?? 0;
  }

  create(): void {
    this.fadeInScene();
    const { title, stages } = groups[this.group];
    text(this, W / 2, 200, t(title), 120);
    // Long maps wrap onto two rows.
    const rows = stages.length > 6 ? 2 : 1;
    const perRow = Math.ceil(stages.length / rows);
    const iconScale = rows === 2 ? 0.36 : 0.5;
    stages.forEach((s, i) => {
      const row = Math.floor(i / perRow);
      const inRow = i - row * perRow;
      const count = row === rows - 1 ? stages.length - perRow * row : perRow;
      const gap = W / (count + 1);
      const x = gap * (inRow + 1);
      const y = rows === 2 ? 500 + row * 400 : 760;
      const done = i < this.done;
      const current = i === this.done;
      const img = this.add.image(x, y, s.icon).setScale(s.icon === 'monster' ? iconScale * 0.8 : iconScale).setAlpha(done ? 0.5 : current ? 1 : 0.35);
      if (current) this.tweens.add({ targets: img, y: y - 30, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (done) {
        // What was won in this stage (1-3 stars); a stage that gives none (a shop) just gets a tick.
        const won = starsEarned(this.group, s.id);
        if (won > 0) starRow(this, x, y - (rows === 2 ? 170 : 225), won, rows === 2 ? 0.3 : 0.4);
        else text(this, x + 80, y - 100, '✔', rows === 2 ? 70 : 90);
      }
      text(this, x, y + (rows === 2 ? 170 : 250), t(s.label), rows === 2 ? 54 : 64).setAlpha(current ? 1 : 0.5);
    });
    // A map can be left at any time; winning its last stage leaves it too.
    circleButton(this, '◀', () => this.goBack());
    tapButton(this, W / 2, 1320, t('map.go'), () => { sfx.whoosh(); this.openGame(() => openFromMap(this.group, this.done)); });
  }
}
