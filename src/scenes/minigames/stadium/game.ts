/** The stadium: its lobby and the sports. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { groupIcons } from '../../../core/sceneArt';

export type Scenes = 'Stadium' | 'Football' | 'TableTennis' | 'Karate' | 'Hockey' | 'Basketball' | 'Baseball' | 'League' | 'BaseballLeague';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
  interface GroupNames { stadium: true }
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    Stadium: () => [...groupIcons('stadium'), 'stadium'],
    Football: ['ball-soccer'],
    League: ['ball-soccer'],
    TableTennis: [],
    Karate: ['fireball'], // the fighters are drawn by the scene itself
    Hockey: [],
    Basketball: ['ball-basket', 'hooper-*'],
    Baseball: ['baseball', 'baseball-**'],
    BaseballLeague: ['ball-soccer', 'baseball-fielder'],
  },
  groups: {
    stadium: {
      title: 'group.stadium',
      lobby: 'Stadium',
      stages: [
        { id: 'football', scene: 'League', icon: 'ball-soccer', label: 'stage.football' },
        { id: 'tennis', scene: 'TableTennis', icon: 'paddle', label: 'stage.tennis' },
        { id: 'karate', scene: 'Karate', icon: 'karate-ready', label: 'stage.karate' },
        { id: 'hockey', scene: 'Hockey', icon: 'hockey-icon', label: 'stage.hockey' },
        { id: 'basketball', scene: 'Basketball', icon: 'ball-basket', label: 'stage.basketball' },
        { id: 'baseball', scene: 'BaseballLeague', icon: 'baseball', label: 'stage.baseball' },
      ],
    },
  },
  // Where the street ends.
  town: [{ id: 'stadium', scene: 'Stadium', icon: 'stadium-icon', label: 'stage.stadium', inside: ['stadium'] }],
  // a league's match
  inner: { Football: 'League', Baseball: 'BaseballLeague' },
});
