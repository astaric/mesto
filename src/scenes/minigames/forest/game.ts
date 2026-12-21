/** The forest shooter and its weapon shop. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { forestSave } from './forestSave';

export type Scenes = 'ForestRun' | 'ForestShop';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    ForestRun: ['arctic-**', 'cave-**', 'forest-**', 'hell-**', 'bunny', 'cloud', 'crosshair', 'fireball', 'hill', 'rock', 'tree'],
    ForestShop: ['forest-gun**'],
  },
  // First time at the forest gate: look at the weapons before going in.
  town: [{ id: 'forest', scene: 'ForestRun', icon: 'forest-icon', label: 'stage.forest', via: () => (forestSave.best === 0 ? 'ForestShop' : undefined) }],
});
