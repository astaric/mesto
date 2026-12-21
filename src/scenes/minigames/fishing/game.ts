/** The fishing boat. */
import { defineGame } from '../../../core/game';

export type Scenes = 'FishingBoat';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: { FishingBoat: ['boat', 'cloud', 'fish', 'net-*', 'person', 'rock', 'sea-fish-small'] },
  town: [{ id: 'boat', scene: 'FishingBoat', icon: 'boat-icon', label: 'stage.boat' }],
});
