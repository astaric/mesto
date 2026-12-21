import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { WestTown } from './WestTown';
import { GoldMine } from './gold/GoldMine';
import { GoldDig } from './gold/GoldDig';
import { GoldCart } from './gold/GoldCart';
import { GoldPan } from './gold/GoldPan';
import { GoldClaw } from './gold/GoldClaw';
import { OilField } from './OilField';
import { Bandits } from './Bandits';
import { BankRobbery } from './BankRobbery';
import { Jail } from './jail/Jail';

export default { WestTown, GoldMine, GoldDig, GoldCart, GoldPan, GoldClaw, OilField, Bandits, BankRobbery, Jail } satisfies Record<Scenes, SceneClass>;
