// Drag and drop. `draggable` is for a thing that lies on the screen and is picked up itself; `carrier` for one that
// appears under the finger (an apple out of the basket, an ingredient out of its tin). Both follow one finger, the one
// that picked the thing up. No Phaser at run time, so it is tested.
import type Phaser from 'phaser';

/** A finger that lifted less than `slop` from where it went down tapped. */
export const isTap = (p: Phaser.Input.Pointer, slop: number): boolean => p.getDistance() < slop;

/** Let a finger drag `obj` (it needs a size) about; `onDrop` says what happens where it is let go. */
export function draggable<T extends Phaser.GameObjects.Container>(obj: T, onDrop: (p: Phaser.Input.Pointer) => void): T {
  obj.setInteractive({ draggable: true });
  obj.on('drag', (_p: Phaser.Input.Pointer, x: number, y: number) => { obj.setPosition(x, y); });
  obj.on('dragend', onDrop);
  return obj;
}

export interface Carried {
  move(p: Phaser.Input.Pointer): void;
  drop(p: Phaser.Input.Pointer): void;
  /** Taken out of the hand by the scene, not let go (`cancel()`). */
  cancel?(): void;
}

export interface Carrier {
  /** Something is being carried: there is one at a time. */
  readonly busy: boolean;
  /** The finger `p` picks something up, from its `pointerdown`. Ignored while something is carried. */
  take(p: Phaser.Input.Pointer, thing: Carried): void;
  /** Empty the hand: what was in it is not dropped. */
  cancel(): void;
}

/** One per scene: what the finger that picked something up is carrying. Other fingers are left alone. */
export function carrier(input: Phaser.Input.InputPlugin): Carrier {
  let held: { id: number; thing: Carried } | undefined;
  const move = (p: Phaser.Input.Pointer): void => { if (held?.id === p.id) held.thing.move(p); };
  const up = (p: Phaser.Input.Pointer): void => {
    if (held?.id !== p.id) return;
    const { thing } = held;
    held = undefined;
    thing.drop(p);
  };
  input.on('pointermove', move).on('pointerup', up).on('pointerupoutside', up);
  return {
    get busy() { return !!held; },
    take(p, thing) { held ??= { id: p.id, thing }; },
    cancel() {
      held?.thing.cancel?.();
      held = undefined;
    },
  };
}
