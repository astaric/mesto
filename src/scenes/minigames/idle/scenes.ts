import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { IdleMill } from './IdleMill';

export default { IdleMill } satisfies Record<Scenes, SceneClass>;
