import { describe, expect, it } from 'vitest';

// Boot starts the first scene, `openScene.ts` is how all the others are opened, and `dev/` drives the game from outside.
const sources = import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts', '!../dev/**', '!../scenes/Boot.ts', '!./openScene.ts'], { query: '?raw', import: 'default', eager: true });

describe('opening scenes', () => {
  it('never reuses a scene object: no code starts one through Phaser', () => {
    const phaser = /\bscene\??\.(start|restart|launch|switch|run|transition)\(/;
    expect(Object.keys(sources).length).toBeGreaterThan(50);
    expect(Object.entries(sources).filter(([, code]) => phaser.test(code)).map(([file]) => file)).toEqual([]);
  });
});
