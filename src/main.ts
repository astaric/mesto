import Phaser from 'phaser';
import { W, H } from './core/layout';
import { CREAM_CSS } from './core/theme';
import { scenes } from './scenes/registry';
import { resetProgress, RESET_EVENT } from './core/reset';
import { OFFLINE } from './offline/config';
import { startOffline, stopOffline } from './offline/client';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: CREAM_CSS,
  input: { activePointers: 3 },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: Object.values(scenes),
});

// The hold-to-reload button (index.html) also wipes the saved coins, pet and weapons.
window.addEventListener(RESET_EVENT, resetProgress);

if (import.meta.env.DEV) (window as any).__game = game;

// Mobile browsers report the new window size late after a rotation, so the FIT
// scale is computed from the old size and the canvas ends up too big (looks zoomed
// in). Re-fit now and a few times after every resize/rotation.
const refit = () => {
  game.scale.getParentBounds();
  game.scale.refresh();
};
const refitSoon = () => {
  refit();
  [50, 150, 300, 600, 1000].forEach((ms) => window.setTimeout(refit, ms));
};
window.addEventListener('resize', refitSoon);
window.addEventListener('orientationchange', refitSoon);
screen.orientation?.addEventListener?.('change', refitSoon);
window.visualViewport?.addEventListener('resize', refitSoon);

// Offline play (`src/offline/`), in the build only. A browser has no service workers over plain HTTP (the LAN).
if (!import.meta.env.PROD || !OFFLINE) stopOffline();
else if ('serviceWorker' in navigator) {
  startOffline({
    build: __BUILD_ID__,
    workers: navigator.serviceWorker,
    onTitle: () => game.scene.isActive('Title'),
    visible: () => document.visibilityState === 'visible',
    onVisible: (run) => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); }),
    every: (ms, run) => { window.setInterval(run, ms); },
    memory: sessionStorage,
    reload: () => location.reload(),
  });
}
