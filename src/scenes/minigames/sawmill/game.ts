/** The sawmill: chop, saw, make things, sell them. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';

export type Scenes = 'Sawmill';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: { Sawmill: ['cloud', 'forest-pine', 'log', 'mill-**', 'person', 'plank', 'tree', 'wood-*', 'worker'] },
  town: [{ id: 'mill', scene: 'Sawmill', icon: 'mill-icon', label: 'stage.mill' }],
});
