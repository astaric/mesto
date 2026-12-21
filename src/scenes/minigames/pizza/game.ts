/** The pizzeria. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { SCATTERED_LAYERS, splitPieces } from './pizzaScatter';

export type Scenes = 'PizzaMaker';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: { PizzaMaker: ['pizza-**'] },
  town: [{ id: 'pizza', scene: 'PizzaMaker', icon: 'pizza-icon', label: 'stage.pizza' }],
  pieces: { layers: SCATTERED_LAYERS, split: splitPieces },
});
