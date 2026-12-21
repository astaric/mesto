/** Every play of a scene gets a new object, so its field initialisers are the state it starts from and `create()` has
 *  nothing to reset. Phaser would keep one object per scene key (and the data it was last started with), so the object is
 *  taken out of the scene manager and a new one of the same class put in. */

/** The part of `Phaser.Scenes.SceneManager` this needs. */
export interface SceneStore {
  getScene(key: string): object;
  stop(key: string): unknown;
  remove(key: string): unknown;
  add(key: string, scene: never, autoStart: boolean, data?: object): unknown;
}

/** The part of `Phaser.Game` this needs. */
export interface SceneGame {
  scene: SceneStore;
  events: { once(event: string, run: () => void): unknown };
}

/** Start a new object of scene `key` with `data` (and only that). Not from inside a game step: the scene manager would
 *  put the removal off until after the add, so go through `switchScene` there. */
export function freshScene(scenes: SceneStore, key: string, data?: object): void {
  const SceneClass = scenes.getScene(key).constructor;
  scenes.stop(key); // shut down first: removing a running scene destroys it without its shutdown listeners
  scenes.remove(key);
  scenes.add(key, SceneClass as never, true, data);
}

/** Leave scene `from` for a fresh `key` (the same one, to start over), as the next frame begins. */
export function switchScene(game: SceneGame, from: string, key: string, data?: object): void {
  game.events.once('prestep', () => {
    game.scene.stop(from);
    freshScene(game.scene, key, data);
  });
}
