import Phaser from 'phaser';
import { W, H } from '../../../core/layout';
import { text, tapButton } from '../../../core/touch';
import { coinCounter, outlined, starRow, band } from '../../../core/ui';
import { t } from '../../../i18n';
import type { GameScene } from '../../../core/GameScene';

export interface EndInfo { win: boolean; meters: number; score: number; quests: number; stars: number; record: boolean; best: number }

/** The result screen laid over the frozen run: stars, distance, quests, record and the three buttons. */
export function showEndScreen(
  scene: GameScene, i: EndInfo, on: { again: () => void; finish: () => void; shop: () => void },
): void {
  // all of it on the HUD: it covers the run's HUD, under ◀
  const put = <T extends Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth>(o: T, depth = 2000): T => scene.hud.add(o).setDepth(depth);
  put(band(scene, 0, H, 0x000000, 0.55), 1900);
  put(outlined(text(scene, W / 2, 330, t(i.win ? 'forest.victory' : 'forest.gameOver'), 150), '#ffffff', 16));
  starRow(scene, W / 2, 560, i.stars, 1.1).forEach((s) => put(s));
  put(text(scene, W / 2, 760, t('forest.distance', { n: i.meters }), 90).setColor('#ffffff').setStroke('#2c4a33', 12));
  put(text(scene, W / 2, 880, t('forest.quests', { done: i.quests, score: i.score }), 80).setColor('#ffffff').setStroke('#2c4a33', 12));
  put(outlined(text(scene, W / 2, 1000, i.record ? t('forest.newRecord') : t('forest.record', { n: i.best }), 70), '#fff6a8', 12));
  const wallet = coinCounter(scene);
  wallet.icon.setDepth(2000); wallet.label.setDepth(2000);
  put(tapButton(scene, W / 2 - 340, 1170, t('common.again'), on.again), 2001);
  put(tapButton(scene, W / 2 + 340, 1170, t('forest.finish'), on.finish), 2001);
  put(tapButton(scene, W / 2, 1360, t('forest.shop'), on.shop), 2001);
}
