import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { HuntLookout } from './HuntLookout';
import { HuntShop } from './HuntShop';

export default { HuntLookout, HuntShop } satisfies Record<Scenes, SceneClass>;
