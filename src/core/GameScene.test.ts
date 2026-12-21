import { describe, expect, it, vi } from 'vitest';
import { GameScene } from './GameScene';

// Only the exit guard is under test: a bare class stands in for Phaser's Scene.
vi.mock('phaser', () => ({ default: { Scene: class {} } }));

class Probe extends GameScene {
  readonly start = vi.fn();
  private faded: (() => void)[] = [];

  constructor() {
    super();
    Object.assign(this, {
      scene: { start: this.start },
      cameras: { main: { setBackgroundColor: () => {} } },
      hudLayer: { camera: {
        fadeIn: () => {}, fadeOut: () => {},
        once: (_event: string, done: () => void) => this.faded.push(done),
      } },
    });
  }

  override fillScreen(): void {} // there is no screen here
  open(): void { this.fadeInScene(); }
  go(key: 'Title' | 'GameSelect'): void { this.fadeToScene(key); }
  finishFade(): void { this.faded.splice(0).forEach((done) => done()); }
  claim(): boolean { return this.claimExit(); }
}

describe('leaving a scene', () => {
  it('only the first exit counts, so two scenes can never be started', () => {
    const s = new Probe();
    s.open();
    s.go('Title');
    s.go('GameSelect');
    expect(s.claim()).toBe(false);
    s.finishFade();
    expect(s.start.mock.calls).toEqual([['Title', undefined]]);
  });

  it('can be left again when the same scene is opened another time', () => {
    const s = new Probe();
    s.open();
    s.go('Title');
    s.finishFade();
    s.open();
    s.go('GameSelect');
    s.finishFade();
    expect(s.start).toHaveBeenLastCalledWith('GameSelect', undefined);
  });
});
