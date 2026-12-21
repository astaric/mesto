/** The airport and the sea island it flies to. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { PET_ART } from '../../../core/sceneArt';

export type Scenes = 'Airport' | 'SeaIsland';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    // The last five: what lies on the island it flies to, named in the logic both share.
    Airport: [...PET_ART, 'cloud', 'palm', 'plane', 'suitcase', 'ticket-seller', 'crab', 'octopus', 'sea-fish-small', 'shell', 'starfish'],
    SeaIsland: ['boat', 'cloud', 'crab', 'fish', 'octopus', 'palm', 'plane', 'sea-fish-small', 'shell', 'starfish'],
  },
  town: [{ id: 'airport', scene: 'Airport', icon: 'airport-icon', label: 'stage.airport' }],
});
