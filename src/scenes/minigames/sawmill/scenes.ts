import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { Sawmill } from './Sawmill';

export default { Sawmill } satisfies Record<Scenes, SceneClass>;
