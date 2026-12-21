import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { ForestRun } from './ForestRun';
import { ForestShop } from './ForestShop';

export default { ForestRun, ForestShop } satisfies Record<Scenes, SceneClass>;
