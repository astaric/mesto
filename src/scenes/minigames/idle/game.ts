/** The idle sawmill (experiment, docs/minigames/idle.md). It draws everything itself. */
import { defineGame } from '../../../core/game';

export type Scenes = 'IdleMill';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: { IdleMill: [] },
  town: [{ id: 'idle', scene: 'IdleMill', icon: 'mill-icon', label: 'stage.idle' }],
});
