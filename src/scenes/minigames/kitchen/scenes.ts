import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { CrumbCatch } from './CrumbCatch';
import { Transform } from './Transform';
import { FeedMonster } from './FeedMonster';
import { OctopusCatch } from './OctopusCatch';
import { FishCut } from './FishCut';
import { Cook } from './Cook';
import { FishShop } from './FishShop';

export default { CrumbCatch, Transform, FeedMonster, OctopusCatch, FishCut, Cook, FishShop } satisfies Record<Scenes, SceneClass>;
