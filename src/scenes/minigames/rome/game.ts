/** Ancient Rome, beyond the time portal. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { groupIcons } from '../../../core/sceneArt';

export type Scenes = 'RomeCamp' | 'Pottery' | 'Forge' | 'Battlefield';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
  interface GroupNames { rome: true }
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    RomeCamp: () => [...groupIcons('rome'), 'person', 'portal-swirl', 'rome-army', 'rome-cypress', 'rome-forge', 'rome-pottery'],
    Pottery: ['rome-vase-*'],
    Forge: ['roman-sword', 'rome-furnace', 'rome-hammer'],
    Battlefield: ['roman-civilian', 'roman-enemy', 'roman-leader', 'roman-soldier', 'rome-cypress'],
  },
  groups: {
    rome: {
      title: 'group.rome',
      lobby: 'RomeCamp',
      stages: [
        { id: 'pottery', scene: 'Pottery', icon: 'amphora', label: 'stage.pottery' },
        { id: 'forge', scene: 'Forge', icon: 'roman-sword', label: 'stage.forge' },
        { id: 'army', scene: 'Battlefield', icon: 'roman-helmet', label: 'stage.army' },
      ],
    },
  },
});
