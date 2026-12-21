/** The time portal in the town. The places beyond it are games of their own (`rome/`, `west/`). */
import { defineGame } from '../../../core/game';

export type Scenes = 'TimePortal';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: { TimePortal: ['portal-swirl', 'roman-helmet', 'west-sheriff'] },
  // The south row, west: TimePortal asks where to go, to one of those `inside`.
  town: [{ id: 'portal', scene: 'TimePortal', icon: 'portal-icon', label: 'stage.portal', inside: ['rome', 'west'] }],
});
