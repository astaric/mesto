import { describe, expect, it } from 'vitest';
import { freshScene, switchScene, type SceneStore } from './openScene';

class Play {
  score = 0;
  data: object | undefined;
  running = false;
}

/** A scene manager that holds one object per key, as Phaser's does. */
function store() {
  const scenes = new Map<string, Play>([['A', new Play()], ['B', new Play()]]);
  const log: string[] = [];
  const manager: SceneStore = {
    getScene: (key) => scenes.get(key)!,
    stop: (key) => { log.push(`stop ${key}`); scenes.get(key)!.running = false; },
    remove: (key) => { log.push(`remove ${key}`); scenes.delete(key); },
    add: (key, SceneClass: new () => Play, autoStart, data) => {
      log.push(`add ${key}`);
      scenes.set(key, Object.assign(new SceneClass(), { running: autoStart, data }));
    },
  };
  return { scenes, manager, log };
}

describe('a new play', () => {
  it('is a new object of the same class, so nothing of the last play is left', () => {
    const { scenes, manager, log } = store();
    const last = scenes.get('A')!;
    last.score = 7;
    freshScene(manager, 'A');
    const next = scenes.get('A')!;
    expect(next).not.toBe(last);
    expect(next).toBeInstanceOf(Play);
    expect(next.score).toBe(0);
    expect(next.running).toBe(true);
    // the old one shuts down before it is destroyed
    expect(log).toEqual(['stop A', 'remove A', 'add A']);
  });

  it('gets only the data it is opened with', () => {
    const { scenes, manager } = store();
    freshScene(manager, 'A', { level: 3 });
    expect(scenes.get('A')!.data).toEqual({ level: 3 });
    freshScene(manager, 'A');
    expect(scenes.get('A')!.data).toBeUndefined();
  });

  it('is switched to as the next frame begins, leaving the scene it came from', () => {
    const { scenes, manager, log } = store();
    let frame = (): void => {};
    switchScene({ scene: manager, events: { once: (_event, run) => { frame = run; } } }, 'A', 'B', { level: 2 });
    expect(log).toEqual([]);
    frame();
    expect(log).toEqual(['stop A', 'stop B', 'remove B', 'add B']);
    expect(scenes.get('B')!.data).toEqual({ level: 2 });
  });
});
