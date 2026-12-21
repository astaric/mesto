// A stand-in for a scene's input and its pointers, for the Phaser-free parts that listen to them.
import type Phaser from 'phaser';

type Listener = (...args: unknown[]) => void;

export function fakeInput(): { input: Phaser.Input.InputPlugin; emit: (event: string, ...args: unknown[]) => void } {
  const listeners = new Map<string, Set<Listener>>();
  const input = {
    on(event: string, fn: Listener) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
      return input;
    },
    off(event: string, fn: Listener) {
      listeners.get(event)?.delete(fn);
      return input;
    },
  };
  return {
    input: input as unknown as Phaser.Input.InputPlugin,
    emit: (event, ...args) => listeners.get(event)?.forEach((fn) => fn(...args)),
  };
}

/** A pointer that is down at height `y`, `distance` away from where it went down. */
export const finger = (id: number, y = 0, distance = 0): Phaser.Input.Pointer =>
  ({ id, y, isDown: true, getDistance: () => distance }) as unknown as Phaser.Input.Pointer;

/** A finger at (x, y), in the world and on the screen alike, `distance` away from where it went down. */
export const fingerAt = (id: number, x: number, y: number, distance = 0): Phaser.Input.Pointer =>
  ({ id, x, y, worldX: x, worldY: y, isDown: true, getDistance: () => distance }) as unknown as Phaser.Input.Pointer;
