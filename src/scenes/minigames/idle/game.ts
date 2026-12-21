/** The idle sawmill (experiment, docs/minigames/idle.md). It draws everything itself. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';

export type Scenes = 'IdleMill';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: { IdleMill: [] },
  town: [{ id: 'idle', scene: 'IdleMill', icon: 'mill-icon', label: 'stage.idle' }],
});
