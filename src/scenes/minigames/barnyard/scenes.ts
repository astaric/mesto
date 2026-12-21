import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { FarmShoot } from './FarmShoot';
import { EggCollect } from './EggCollect';
import { CowMilk } from './CowMilk';
import { SheepShear } from './SheepShear';
import { PigFeed } from './PigFeed';
import { RabbitFeed } from './RabbitFeed';

export default { FarmShoot, EggCollect, CowMilk, SheepShear, PigFeed, RabbitFeed } satisfies Record<Scenes, SceneClass>;
