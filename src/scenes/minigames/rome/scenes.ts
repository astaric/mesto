import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { RomeCamp } from './RomeCamp';
import { Pottery } from './Pottery';
import { Forge } from './Forge';
import { Battlefield } from './Battlefield';

export default { RomeCamp, Pottery, Forge, Battlefield } satisfies Record<Scenes, SceneClass>;
