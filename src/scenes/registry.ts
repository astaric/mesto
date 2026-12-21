/** Every scene, under the key it passes to `super(...)` (the class name), for `main.ts` to register. Each game lists its
 *  classes in the `scenes.ts` next to its `game.ts`. `SceneKey` (`core/names.ts`) is the only type that may name a scene,
 *  so a typo in a stage fails `tsc`. */
import './games'; // first: the games' data is there when a scene module is evaluated
import type Phaser from 'phaser';
import { Boot } from './Boot';
import shell from './scenes';

export type SceneClass = new () => Phaser.Scene;

const found = import.meta.glob<Record<string, SceneClass>>('./minigames/*/scenes.ts', { eager: true, import: 'default' });

export const scenes: Record<string, SceneClass> = Object.assign({ Boot }, shell, ...Object.values(found)); // Boot starts
