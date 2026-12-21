/** The sawmill: chop, saw, make things, sell them. */
import { defineGame } from '../../../core/game';

export type Scenes = 'Sawmill';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: { Sawmill: ['cloud', 'forest-pine', 'log', 'mill-**', 'person', 'plank', 'tree', 'wood-*', 'worker'] },
  town: [{ id: 'mill', scene: 'Sawmill', icon: 'mill-icon', label: 'stage.mill' }],
});
