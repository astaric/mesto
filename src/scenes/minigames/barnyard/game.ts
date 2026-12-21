/** The farm: the hen house map with its shooter, the egg barn and the animals in the yard. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';

export type Scenes = 'FarmShoot' | 'EggCollect' | 'CowMilk' | 'SheepShear' | 'PigFeed' | 'RabbitFeed';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
  interface GroupNames { farm: true }
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    FarmShoot: ['barn', 'blood-drop', 'blood-pool', 'cloud', 'crosshair', 'feather', 'fence', 'grass-tuft', 'hen',
      'hen-gold-*', 'hen-real-*', 'hill', 'hunter-*', 'pig', 'pig-real-*', 'tree'],
    EggCollect: ['basket', 'chick', 'egg', 'egg-gold', 'hen', 'nest'],
    CowMilk: ['cow', 'jug', 'milk'],
    SheepShear: ['basket', 'cloud', 'shears', 'sheep-shorn', 'tree', 'wool'],
    PigFeed: ['apple', 'basket', 'blood-drop', 'fence', 'ham', 'knife', 'pig'],
    RabbitFeed: ['basket', 'bunny', 'carrot', 'tree'],
  },
  groups: {
    farm: {
      title: 'group.farm',
      stages: [
        { id: 'hens', scene: 'FarmShoot', icon: 'hen', label: 'stage.hens', data: { animals: ['hen'], goal: 10, speed: 1 } },
        { id: 'pigs', scene: 'FarmShoot', icon: 'pig', label: 'stage.pigs', data: { animals: ['pig'], goal: 10, speed: 1.3 } },
        { id: 'all', scene: 'FarmShoot', icon: 'hen-gold', label: 'stage.all', data: { animals: ['hen', 'pig'], goal: 15, speed: 1.6, gold: true } },
      ],
    },
  },
  town: [
    { id: 'eggs', scene: 'EggCollect', icon: 'egg', label: 'stage.eggs' },
    { id: 'farm', scene: 'StageMap', icon: 'hen', label: 'stage.hunt', data: { group: 'farm' }, inside: ['farm'] },
    { id: 'cows', scene: 'CowMilk', icon: 'cow', label: 'stage.cows' },
    { id: 'sheep', scene: 'SheepShear', icon: 'sheep', label: 'stage.sheep' },
    { id: 'pigsty', scene: 'PigFeed', icon: 'pig', label: 'stage.pigsty' },
    { id: 'rabbits', scene: 'RabbitFeed', icon: 'bunny', label: 'stage.rabbits' },
  ],
});
