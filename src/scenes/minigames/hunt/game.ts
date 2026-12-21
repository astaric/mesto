/** The lookout hunt and its rifle shop. */
import { defineGame } from '../../../core/game';

export type Scenes = 'HuntLookout' | 'HuntShop';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: {
    HuntLookout: ['blood-drop', 'blood-pool', 'cloud', 'crosshair', 'deer-*', 'forest-pine', 'grass-tuft', 'hound-run-*-*',
      'hunt-*', 'lookout', 'rifle', 'tree'],
    HuntShop: ['hunt-*', 'rifle'],
  },
  // The lookout always starts at the rifle shop, which goes on to the hunt.
  town: [{ id: 'lookout', scene: 'HuntLookout', icon: 'lookout-icon', label: 'stage.lookout', via: () => 'HuntShop' }],
});
