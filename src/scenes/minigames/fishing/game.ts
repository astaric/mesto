/** The fishing boat. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';

export type Scenes = 'FishingBoat';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: { FishingBoat: ['boat', 'cloud', 'fish', 'net-*', 'person', 'rock', 'sea-fish-small'] },
  town: [{ id: 'boat', scene: 'FishingBoat', icon: 'boat-icon', label: 'stage.boat' }],
});
