/** The time portal in the town. The places beyond it are games of their own (`rome/`, `west/`). */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';

export type Scenes = 'TimePortal';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: { TimePortal: ['portal-swirl', 'roman-helmet', 'west-sheriff'] },
  // The south row, west: TimePortal asks where to go, to one of those `inside`.
  town: [{ id: 'portal', scene: 'TimePortal', icon: 'portal-icon', label: 'stage.portal', inside: ['rome', 'west'] }],
});
