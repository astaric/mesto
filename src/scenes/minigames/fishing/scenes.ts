import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { FishingBoat } from './FishingBoat';

export default { FishingBoat } satisfies Record<Scenes, SceneClass>;
