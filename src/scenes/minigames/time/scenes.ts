import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { TimePortal } from './TimePortal';

export default { TimePortal } satisfies Record<Scenes, SceneClass>;
