import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { Checkout } from './Checkout';
import { PetShop } from './PetShop';
import { SweetShop } from './SweetShop';

export default { Checkout, PetShop, SweetShop } satisfies Record<Scenes, SceneClass>;
