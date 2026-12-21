import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { Airport } from './Airport';
import { SeaIsland } from './SeaIsland';

export default { Airport, SeaIsland } satisfies Record<Scenes, SceneClass>;
