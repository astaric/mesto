import type { SceneClass } from './registry';
import type { Scenes } from './game';
import { Title } from './Title';
import { GameSelect } from './GameSelect';
import { StageMap } from './StageMap';
import { CityHub } from './CityHub';

export default { Title, GameSelect, StageMap, CityHub } satisfies Record<Scenes, SceneClass>;
