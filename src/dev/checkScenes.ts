// Dev server only (`?check`): open every scene, run it for a few seconds of game time and collect what it throws or
// logs. It steps the game by hand, so an exception is caught here instead of stopping the game loop, and a hidden tab
// runs it as fast as a visible one. It only opens scenes: what happens after a tap is not covered.

/** The part of `Phaser.Game` the check drives. */
export interface CheckedGame {
  scene: { keys: object; start(key: string, data?: object): unknown; stop(key: string): unknown };
  step(time: number, delta: number): void;
}

export interface Problem { scene: string; problem: string }

const FRAMES = 180;
const FRAME_MS = 1000 / 60;

const describe = (e: unknown): string => (e instanceof Error ? (e.stack ?? e.message).split('\n').slice(0, 3).join(' ') : String(e));

export async function checkScenes(
  game: CheckedGame,
  setUp: (scene: string) => object | undefined,
  onScene: (scene: string, done: number, total: number) => void = () => {},
): Promise<{ checked: number; problems: Problem[] }> {
  const scenes = Object.keys(game.scene.keys).filter((k) => k !== 'Boot');
  const problems: Problem[] = [];
  const { error, warn } = console;
  let time = 0;
  for (const [i, scene] of scenes.entries()) {
    onScene(scene, i, scenes.length);
    const found = new Set<string>(); // the same error every frame is reported once
    const note = (...args: unknown[]): void => { found.add(args.map(describe).join(' ')); };
    const attempt = (run: () => void): boolean => {
      try { run(); return true; } catch (e) { note(e); return false; }
    };
    console.error = console.warn = note;
    try {
      if (attempt(() => game.scene.start(scene, setUp(scene)))) {
        for (let f = 0; f < FRAMES; f++) if (!attempt(() => game.step((time += FRAME_MS), FRAME_MS))) break;
      }
      // Everything, not just `scene`: it may have moved on to another scene or launched one beside it.
      for (const key of scenes) attempt(() => game.scene.stop(key));
    } finally {
      console.error = error;
      console.warn = warn;
    }
    problems.push(...[...found].map((problem) => ({ scene, problem })));
    await new Promise((r) => setTimeout(r)); // let the page breathe between scenes
  }
  return { checked: scenes.length, problems };
}
