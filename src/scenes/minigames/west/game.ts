/** The Wild West, beyond the time portal. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { groupIcons } from '../../../core/sceneArt';

export type Scenes = 'WestTown' | 'GoldMine' | 'GoldDig' | 'GoldCart' | 'GoldPan' | 'GoldClaw' | 'OilField' | 'Bandits' | 'BankRobbery' | 'Jail';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
  interface GroupNames { west: true }
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    WestTown: () => [...groupIcons('west'), 'person', 'portal-swirl', 'west-bandits', 'west-bank', 'west-cactus', 'west-gold', 'west-jail', 'west-oil'],
    GoldMine: ['west-cart', 'west-claw', 'west-miner', 'west-pan'],
    GoldDig: ['gold-nugget', 'rock', 'west-miner'],
    GoldCart: ['gold-nugget', 'west-cart', 'west-rock'],
    GoldPan: ['gold-nugget', 'west-pan'],
    GoldClaw: ['gold-nugget', 'west-claw', 'west-rock'],
    OilField: ['oil-derrick'],
    Bandits: ['west-bandit', 'west-lady'],
    BankRobbery: ['money-bag', 'west-guard', 'west-safe'],
    Jail: ['west-gold', 'west-guard'],
  },
  groups: {
    west: {
      title: 'group.west',
      lobby: 'WestTown',
      stages: [
        { id: 'gold', scene: 'GoldMine', icon: 'gold-nugget', label: 'stage.gold' },
        { id: 'oil', scene: 'OilField', icon: 'oil-derrick', label: 'stage.oil' },
        { id: 'bandits', scene: 'Bandits', icon: 'west-bandit', label: 'stage.bandits' },
        { id: 'bank', scene: 'BankRobbery', icon: 'money-bag', label: 'stage.bank' },
        { id: 'jail', scene: 'Jail', icon: 'west-jail-icon', label: 'stage.jail' },
      ],
    },
  },
  // the gold mine's ways
  inner: { GoldDig: 'GoldMine', GoldCart: 'GoldMine', GoldPan: 'GoldMine', GoldClaw: 'GoldMine' },
});
