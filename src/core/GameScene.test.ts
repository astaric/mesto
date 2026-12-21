import { describe, expect, it, vi } from 'vitest';
import { GameScene } from './GameScene';
import { loadSceneArt } from './loadArt';

// Only the exit guard and the one-play rule are under test: a bare class stands in for Phaser's Scene.
vi.mock('phaser', () => ({ default: { Scene: class {} } }));
vi.mock('./loadArt', () => ({ loadSceneArt: vi.fn() }));

class Probe extends GameScene {
  readonly switched = vi.fn();
  private faded: (() => void)[] = [];

  constructor() {
    super();
    Object.assign(this, {
      sys: { settings: { key: 'Probe' } },
      cameras: { main: { setBackgroundColor: () => {} } },
      hudLayer: { camera: {
        fadeIn: () => {}, fadeOut: () => {},
        once: (_event: string, done: () => void) => this.faded.push(done),
      } },
    });
  }

  protected override switchTo(key: string, data?: object): void { this.switched(key, data); }
  override fillScreen(): void {} // there is no screen here
  open(): void { this.fadeInScene(); }
  go(key: 'Title' | 'GameSelect'): void { this.fadeToScene(key); }
  again(data?: object): void { this.reopen(data); }
  finishFade(): void { this.faded.splice(0).forEach((done) => done()); }
  claim(): boolean { return this.claimExit(); }
}

describe('leaving a scene', () => {
  it('only the first exit counts, so two scenes can never be started', () => {
    const s = new Probe();
    s.open();
    s.go('Title');
    s.go('GameSelect');
    s.again();
    expect(s.claim()).toBe(false);
    s.finishFade();
    expect(s.switched.mock.calls).toEqual([['Title', undefined]]);
  });

  it('can be to the same scene, started over', () => {
    const s = new Probe();
    s.open();
    s.again({ page: 2 });
    s.go('Title');
    s.finishFade();
    expect(s.switched.mock.calls).toEqual([['Probe', { page: 2 }]]);
  });
});

describe('one scene object', () => {
  it('is one play: starting it again throws, as its fields hold what the last play left', () => {
    const s = new Probe();
    s.preload();
    expect(loadSceneArt).toHaveBeenCalledOnce();
    expect(() => s.preload()).toThrow('Probe was started again');
  });
});
