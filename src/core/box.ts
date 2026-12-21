/** A rectangle by its middle: where a thing is drawn and tapped, for a screen that tests taps without Phaser. */
export interface Box { x: number; y: number; w: number; h: number }

export const inside = (b: Box, x: number, y: number): boolean => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2;
