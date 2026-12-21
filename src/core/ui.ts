import Phaser from 'phaser';
import { W, H, BLEED } from './layout';
import type { GameScene } from './GameScene';
import { INK, INK_CSS, FONT } from './theme';
import { sfx } from './sfx';
import { text } from './touch';
import { profile, spend } from './profile';
import { formatNumber } from './format';
import { priceSlots, type PriceSlots } from './priceLayout';

/** A tap that already did its job is ignored for this long, so a double tap cannot start a scene twice. */
export const TAP_GUARD_MS = 700;

/** Wrap a tap handler: pop sound, and ignored while a previous tap is still being handled. */
export function guardedTap(scene: Phaser.Scene, onTap: () => void): () => void {
  let busy = false;
  return () => {
    if (busy) return;
    busy = true;
    sfx.pop();
    scene.time.delayedCall(TAP_GUARD_MS, () => { busy = false; });
    onTap();
  };
}

/** The round white button used for back / home: a glyph on a disc, 160 px hit area, `(x, y)` is its centre. */
export function circleButton(
  scene: GameScene, glyph: string, onTap: () => void,
  opts: { x?: number; y?: number; fontSize?: number; dy?: number } = {},
): Phaser.GameObjects.Container {
  const { x = 100, y = 100, fontSize = 60, dy = 0 } = opts;
  const bg = scene.add.circle(0, 0, 64, 0xffffff, 0.75).setStrokeStyle(8, INK);
  const label = scene.add.text(glyph === '◀' ? -4 : 0, dy, glyph, { fontFamily: FONT, fontSize: `${fontSize}px`, color: INK_CSS }).setOrigin(0.5);
  const c = scene.add.container(x, y, [bg, label]).setSize(160, 160).setInteractive();
  c.on('pointerdown', guardedTap(scene, onTap));
  // one in a top corner of the design area belongs in the corner of the screen
  const inCorner = y >= 0 && y <= 250 && (x <= 250 || x >= W - 250);
  return inCorner ? scene.hud.pin(c, x, y) : scene.hud.add(c);
}

/** White (or `color`) text with the ink outline, for HUD text that must read over any background. */
export function outlined(t: Phaser.GameObjects.Text, color = '#ffffff', thickness = 12): Phaser.GameObjects.Text {
  return t.setColor(color).setStroke(INK_CSS, thickness);
}

// ---------- the HUD every minigame shares ----------
// All of these (and `circleButton`) go on the scene's HUD layer (`hud.ts`). The title and the counter stay at their
// place in the design area; a scene that wants them against the screen's edge pins them (`hud.pin`).

/** Where the HUD sits: the title across the top, the counter under it, the coin wallet in the top-right corner. */
export const HUD = { titleY: 120, counterY: 240, coinY: 90 } as const;
/** Titles of busy games fade after this long, so they do not cover the play field. */
export const TITLE_FADE_MS = 3000;

/** What to do, at the top of the screen. `fade`: dim it after a moment (for games with things moving about). */
export function hudTitle(scene: GameScene, s: string, opts: { fade?: boolean } = {}): Phaser.GameObjects.Text {
  const title = scene.hud.add(text(scene, W / 2, HUD.titleY, s, 90).setWordWrapWidth(W - 400));
  if (opts.fade) scene.tweens.add({ targets: title, alpha: 0.45, delay: TITLE_FADE_MS, duration: 600 });
  return title;
}

export interface Counter { readonly value: number; readonly goal: number; readonly reached: boolean; set(n: number): void; add(n?: number): number; label: Phaser.GameObjects.Text }

/** "n / goal" under the title, with a little pulse whenever it changes. */
export function counter(scene: GameScene, goal: number): Counter {
  const label = scene.hud.add(outlined(text(scene, W / 2, HUD.counterY, `0 / ${goal}`, 80)));
  let n = 0;
  const c: Counter = {
    get value() { return n; },
    goal,
    get reached() { return n >= goal; },
    set(v: number) {
      n = v;
      label.setText(`${n} / ${goal}`);
      scene.tweens.add({ targets: label, scale: 1.25, duration: 90, yoyo: true });
    },
    add(d = 1) { c.set(n + d); return n; },
    label,
  };
  return c;
}

export interface CoinCounter { icon: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; refresh(): void }

/** The wallet in the top-right corner: the same coin, place and style in every shop and game. */
export function coinCounter(scene: GameScene): CoinCounter {
  const icon = scene.hud.add(scene.add.image(W - 330, HUD.coinY, 'coin').setScale(0.7).setDepth(1000));
  const label = scene.hud.add(outlined(text(scene, W - 200, HUD.coinY, formatNumber(profile.coins), 80)).setDepth(1000));
  scene.onView(() => {
    const safe = scene.safeRect;
    // stay left of the page's reload button (index.html), which is 62 CSS px wide whatever the canvas scale is
    const inset = Math.max(200, 62 * scene.scale.displayScale.x + 100);
    icon.setPosition(safe.right - inset - 130, safe.y + HUD.coinY);
    label.setPosition(safe.right - inset, safe.y + HUD.coinY);
  });
  return {
    icon, label,
    refresh() {
      label.setText(formatNumber(profile.coins));
      scene.tweens.add({ targets: label, scale: 1.3, duration: 100, yoyo: true });
    },
  };
}

/** A row of three stars, `n` of them lit. Centered on (x, y). */
export function starRow(scene: Phaser.Scene, x: number, y: number, n: number, scale = 0.9): Phaser.GameObjects.Image[] {
  return [0, 1, 2].map((i) => {
    const img = scene.add.image(x + (i - 1) * 190 * scale, y - (i === 1 ? 20 * scale : 0), 'star').setScale(scale);
    if (i >= n) img.setAlpha(0.3).setTint(0x888888);
    return img;
  });
}

/** Put a coin and its number around `x`: at `short` for up to two digits, else side by side (`priceLayout.ts`).
 *  Call again after changing the number. */
export function placePrice(coin: Phaser.GameObjects.Image, label: Phaser.GameObjects.Text, x: number, short: PriceSlots): void {
  const gap = parseFloat(String(label.style.fontSize)) * 0.1;
  const at = priceSlots(label.text, coin.displayWidth, label.width, gap, short);
  coin.setX(x + at.coin);
  label.setX(x + at.label);
}

/** A coin and a price, centred on (x, y): what a shop shows under something that costs coins. */
export function priceTag(scene: Phaser.Scene, x: number, y: number, price: number, size = 80): Phaser.GameObjects.Container {
  const coin = scene.add.image(0, 0, 'coin').setScale(size / 114);
  const label = text(scene, 0, 0, formatNumber(price), size);
  placePrice(coin, label, 0, { coin: -size * 0.8, label: size * 0.35 });
  return scene.add.container(x, y, [coin, label]);
}

/** Take `price` from the wallet for a purchase. Without enough coins nothing is taken, the wallet shakes and it is false. */
export function pay(scene: Phaser.Scene, wallet: CoinCounter, price: number): boolean {
  if (!spend(price)) {
    sfx.burp();
    scene.tweens.add({ targets: wallet.label, x: wallet.label.x + 14, duration: 60, yoyo: true, repeat: 3 });
    return false;
  }
  wallet.refresh();
  return true;
}

/** A full-width strip of background from `y` down `h`, reaching past the screen's edges (and past its top or bottom
 *  when it touches the design area's). With `y = 0, h = H` it covers the whole screen: a dimming shade. */
export function band(scene: Phaser.Scene, y: number, h: number, color: number, alpha = 1): Phaser.GameObjects.Rectangle {
  const top = y <= 0 ? y - BLEED : y;
  const bottom = y + h >= H ? y + h + BLEED : y + h;
  return scene.add.rectangle(-BLEED, top, W + 2 * BLEED, bottom - top, color, alpha).setOrigin(0);
}
