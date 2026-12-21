/** The pizzeria. */
import { defineGame } from '../../../core/game';
import { SCATTERED_LAYERS, splitPieces } from './pizzaScatter';

export type Scenes = 'PizzaMaker';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  art: { PizzaMaker: ['pizza-**'] },
  town: [{ id: 'pizza', scene: 'PizzaMaker', icon: 'pizza-icon', label: 'stage.pizza' }],
  pieces: { layers: SCATTERED_LAYERS, split: splitPieces },
});
