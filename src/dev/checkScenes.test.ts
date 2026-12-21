import { describe, expect, it } from 'vitest';
import { checkScenes, type CheckedGame } from './checkScenes';

/** A game whose scenes throw where told to. */
function fakeGame(broken: { create?: string; update?: string; warns?: string }) {
  let running: string | null = null;
  const stopped: string[] = [];
  const game: CheckedGame = {
    scene: {
      keys: { Boot: {}, Fine: {}, BadCreate: {}, BadUpdate: {}, Noisy: {}, Last: {} },
      start(key) {
        running = key;
        if (key === broken.create) throw new Error('no such texture');
      },
      stop(key) { stopped.push(key); if (key === running) running = null; },
    },
    step() {
      if (running === broken.update) throw new Error('x is undefined');
      if (running === broken.warns) console.warn('frame missing');
    },
  };
  return { game, stopped };
}

describe('scene check', () => {
  it('keeps stepping while pictures load, then runs the scene for its full time', async () => {
    const { game } = fakeGame({});
    let loading = 0;
    let steps = 0;
    const step = game.step;
    game.step = (time, delta, draw) => { steps++; if (loading > 0) loading--; step(time, delta, draw); };
    await checkScenes(game, () => undefined, () => {}, { unload: () => { loading = 2; }, busy: () => loading > 0 });
    expect(steps).toBe(5 * (2 + 180));
  });

  it('draws only some frames, the first and the last among them', async () => {
    const { game } = fakeGame({});
    const drawn: boolean[] = [];
    game.step = (_time, _delta, draw) => { drawn.push(draw); };
    await checkScenes(game, () => undefined);
    const scene = drawn.slice(0, 180);
    expect(scene[0]).toBe(true);
    expect(scene[179]).toBe(true);
    expect(scene.filter(Boolean)).toHaveLength(19);
  });

  it('opens every scene but Boot, and a broken one does not stop the rest', async () => {
    const { game, stopped } = fakeGame({ create: 'BadCreate', update: 'BadUpdate', warns: 'Noisy' });
    const opened: string[] = [];
    const { checked, problems } = await checkScenes(game, (s) => { opened.push(s); return undefined; });
    expect(checked).toBe(5);
    expect(opened).toEqual(['Fine', 'BadCreate', 'BadUpdate', 'Noisy', 'Last']);
    expect(problems.map((p) => p.scene)).toEqual(['BadCreate', 'BadUpdate', 'Noisy']);
    expect(problems[0].problem).toContain('no such texture');
    expect(problems[2].problem).toBe('frame missing');
    expect(stopped).toContain('BadCreate');
  });

  it('gives the console back', async () => {
    const before = console.warn;
    await checkScenes(fakeGame({}).game, () => undefined);
    expect(console.warn).toBe(before);
  });
});
