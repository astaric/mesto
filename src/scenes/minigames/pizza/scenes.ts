import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { PizzaMaker } from './PizzaMaker';

export default { PizzaMaker } satisfies Record<Scenes, SceneClass>;
