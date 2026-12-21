/** The shell around the games: the title, the menus and the town. */
import { defineGame } from '../core/game';
import { groupIcons, PET_ART } from '../core/sceneArt';

export type Scenes = 'Title' | 'GameSelect' | 'StageMap' | 'CityHub';

declare module '../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: {
    Title: [],
    GameSelect: () => groupIcons('city'),
    // the signs of every map's stages
    StageMap: () => [...groupIcons('food'), ...groupIcons('farm'), ...groupIcons('octopus'), 'monster'],
    CityHub: () => [...groupIcons('city'), ...PET_ART, 'boat', 'cow', 'customer', 'factory', 'fence', 'forest-pine', 'grass-tuft',
      'hen', 'hen-gold', 'lookout', 'person', 'pig', 'portal-swirl', 'sheep', 'stadium', 'tree', 'worker'],
  },
  // Free roaming: the town has one building per stage, any of them can be entered at any time, in any order, any number
  // of times. Its stages are the games' `town` stages, in the order of the spots in `city/town.ts`.
  groups: { city: { title: 'group.city', lobby: 'CityHub', stages: [] } },
});
