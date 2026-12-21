import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { Stadium } from './Stadium';
import { Football } from './Football';
import { TableTennis } from './TableTennis';
import { Karate } from './Karate';
import { Hockey } from './Hockey';
import { Basketball } from './Basketball';
import { Baseball } from './Baseball';
import { League } from './League';
import { BaseballLeague } from './BaseballLeague';

export default { Stadium, Football, TableTennis, Karate, Hockey, Basketball, Baseball, League, BaseballLeague } satisfies Record<Scenes, SceneClass>;
