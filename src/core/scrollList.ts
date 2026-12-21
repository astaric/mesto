// A list that a finger drags up and down (and the mouse wheel moves). It only keeps the position: what moves with it (a
// camera, a container) is the scene's, in `onScroll`. No Phaser at run time, so it is tested.
import type Phaser from 'phaser';

export interface ScrollOptions {
  /** How far down the list scrolls; asked at every move, as it depends on the screen. */
  max: () => number;
  /** The list was moved to `pos` (0 is the top). */
  onScroll: (pos: number) => void;
  /** A finger moves the list only once it is this far from where it went down; before that it may still be a tap. */
  slop?: number;
  /** Only one finger at a time: the others do nothing until it lifts. */
  oneFinger?: boolean;
  /** A finger went down on the list and lifted without having scrolled it. */
  onTap?: (p: Phaser.Input.Pointer) => void;
}

export interface ScrollList {
  readonly pos: number;
  /** Move to `pos`, kept inside the list. */
  to(pos: number): void;
  /** Stop listening: for a list that closes while its scene goes on. */
  destroy(): void;
}

export function scrollList(input: Phaser.Input.InputPlugin, { max, onScroll, slop = 0, oneFinger = false, onTap }: ScrollOptions): ScrollList {
  let pos = 0;
  // by pointer id: where the finger was when the list last followed it, and whether it has scrolled
  const fingers = new Map<number, { y: number; moved: boolean }>();
  const to = (v: number): void => {
    pos = Math.min(Math.max(v, 0), Math.max(max(), 0));
    onScroll(pos);
  };
  const down = (p: Phaser.Input.Pointer): void => {
    if (oneFinger && fingers.size && !fingers.has(p.id)) return;
    fingers.set(p.id, { y: p.y, moved: false });
  };
  const move = (p: Phaser.Input.Pointer): void => {
    const f = fingers.get(p.id);
    if (!f || !p.isDown) return;
    f.moved ||= p.getDistance() >= slop;
    if (!f.moved) return;
    to(pos + f.y - p.y);
    f.y = p.y;
  };
  const up = (p: Phaser.Input.Pointer): void => {
    const f = fingers.get(p.id);
    if (!f) return;
    fingers.delete(p.id);
    if (!f.moved) onTap?.(p);
  };
  const wheel = (_p: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number): void => { to(pos + dy); };
  input.on('pointerdown', down).on('pointermove', move).on('pointerup', up).on('pointerupoutside', up).on('wheel', wheel);
  return {
    get pos() { return pos; },
    to,
    destroy() {
      input.off('pointerdown', down).off('pointermove', move).off('pointerup', up).off('pointerupoutside', up).off('wheel', wheel);
    },
  };
}
