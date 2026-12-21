/** The kitchen games: the funny food map, the octopus map, the fish shop and the cutting house. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';

export type Scenes = 'CrumbCatch' | 'Transform' | 'FeedMonster' | 'OctopusCatch' | 'FishCut' | 'Cook' | 'FishShop';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
  interface GroupNames { food: true; octopus: true }
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    CrumbCatch: ['chicken-body', 'crumb', 'eyes-giggle', 'mouth-smile'],
    Transform: ['chef-hat', 'chicken-body', 'eyes-happy', 'eyes-surprised', 'mouth-smile', 'nugget'],
    FeedMonster: ['chef-hat', 'eyes-happy', 'monster', 'monster-mouth-*', 'mouth-smile', 'nugget', 'salad'],
    OctopusCatch: ['octopus', 'rock'],
    FishCut: ['board', 'fish', 'knife', 'octopus'],
    Cook: ['garlic', 'lemon', 'octopus', 'oil', 'pot'],
    FishShop: ['fish', 'octopus', 'wrap'],
  },
  groups: {
    food: {
      title: 'group.food',
      stages: [
        { id: 'crumbs', scene: 'CrumbCatch', icon: 'chicken-body', label: 'stage.crumbs' },
        { id: 'poof', scene: 'Transform', icon: 'crumb', label: 'stage.poof' },
        { id: 'feed', scene: 'FeedMonster', icon: 'nugget', label: 'stage.feed' },
      ],
    },
    octopus: {
      title: 'group.octopus',
      stages: [
        { id: 'hunt', scene: 'OctopusCatch', icon: 'octopus', label: 'stage.hunt' },
        { id: 'cut', scene: 'FishCut', icon: 'knife', label: 'stage.cut', data: { catch: 'octopus' } },
        { id: 'cook', scene: 'Cook', icon: 'pot', label: 'stage.cook' },
        { id: 'munch', scene: 'FeedMonster', icon: 'salad', label: 'stage.munch', data: { food: 'salad', title: 'feed.monster' } },
      ],
    },
  },
  town: [
    { id: 'fish', scene: 'FishShop', icon: 'fish-icon', label: 'stage.fish' },
    { id: 'octopus', scene: 'StageMap', icon: 'octopus', label: 'group.octopus', data: { group: 'octopus' }, inside: ['octopus'] },
    { id: 'cut', scene: 'FishCut', icon: 'knife', label: 'stage.cut' },
    { id: 'food', scene: 'StageMap', icon: 'monster', label: 'group.food', data: { group: 'food' }, inside: ['food'] },
  ],
});
