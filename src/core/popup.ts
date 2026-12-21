// Popups: a dim over the whole screen that takes the taps, and whatever lies on it.
import type Phaser from 'phaser';
import { W, H } from './layout';
import type { GameScene } from './GameScene';
import { band, circleButton } from './ui';
import { INK } from './theme';

/** A dim over the whole screen. Nothing under it can be tapped (a scene's own `input.on` handlers still hear the tap). */
export function shade(scene: Phaser.Scene, alpha = 0.5, color = 0x000000): Phaser.GameObjects.Rectangle {
  return band(scene, 0, H, color, alpha).setInteractive();
}

export interface Popup {
  /** The shade and everything on it: add the content here. Destroying it closes the popup. */
  box: Phaser.GameObjects.Container;
  /** Destroy the popup and call `onClose`. */
  close(): void;
}

export interface PopupOptions {
  depth: number;
  dim?: number;
  color?: number;
  /** A sheet of paper in the middle of the screen, with a ✕ in its corner. Positions in the box are then measured from
   *  its middle; without it they are design coordinates. */
  paper?: { w: number; h: number; color: number };
  /** On the HUD layer, over the HUD; otherwise in the world. */
  hud?: boolean;
  onClose?: () => void;
}

export function popup(scene: GameScene, { depth, dim = 0.5, color = 0x000000, paper, hud = false, onClose }: PopupOptions): Popup {
  const box = scene.add.container(paper ? W / 2 : 0, paper ? H / 2 : 0).setDepth(depth);
  const back = shade(scene, dim, color);
  back.setPosition(back.x - box.x, back.y - box.y); // it covers the screen wherever the box is
  box.add(back);
  const close = (): void => {
    box.destroy();
    onClose?.();
  };
  if (paper) {
    box.add(scene.add.rectangle(0, 0, paper.w, paper.h, paper.color).setStrokeStyle(12, INK));
    box.add(circleButton(scene, '✕', close, { x: paper.w / 2 - 50, y: -paper.h / 2 + 60 }));
  }
  if (hud) scene.hud.add(box);
  return { box, close };
}
