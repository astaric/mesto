/** The shops along the top of the town: checkout, pet shop, sweet shop. */
import { defineGame } from '../../../core/game';
import { en } from './en';
import { sl } from './sl';
import { PET_ART } from '../../../core/sceneArt';

export type Scenes = 'Checkout' | 'PetShop' | 'SweetShop';

declare module '../../../core/names' {
  interface TextKeys extends Record<keyof typeof en, true> {}
  interface SceneNames extends Record<Scenes, true> {}
}

export default defineGame<Scenes>({
  text: { en, sl },
  art: {
    Checkout: ['apple', 'banana', 'belt', 'bread', 'cheese', 'customer', 'milk', 'scanner', 'worker'],
    PetShop: [...PET_ART, 'cage'],
    SweetShop: ['cake', 'cherry', 'cream', 'cupcake', 'sprinkles'],
  },
  town: [
    { id: 'checkout', scene: 'Checkout', icon: 'scanner', label: 'stage.checkout' },
    { id: 'pets', scene: 'PetShop', icon: 'cage', label: 'stage.pets' },
    { id: 'sweets', scene: 'SweetShop', icon: 'sweets-icon', label: 'stage.sweets' },
  ],
});
