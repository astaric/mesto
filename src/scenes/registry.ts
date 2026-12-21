import { Boot } from './Boot';
import { Title } from './Title';
import { GameSelect } from './GameSelect';
import { StageMap } from './StageMap';
import { Transform } from './minigames/kitchen/Transform';
import { CityHub } from './CityHub';
import { CrumbCatch } from './minigames/kitchen/CrumbCatch';
import { FeedMonster } from './minigames/kitchen/FeedMonster';
import { Checkout } from './minigames/shops/Checkout';
import { PetShop } from './minigames/shops/PetShop';
import { FarmShoot } from './minigames/barnyard/FarmShoot';
import { SweetShop } from './minigames/shops/SweetShop';
import { FishShop } from './minigames/kitchen/FishShop';
import { EggCollect } from './minigames/barnyard/EggCollect';
import { FishCut } from './minigames/kitchen/FishCut';
import { OctopusCatch } from './minigames/kitchen/OctopusCatch';
import { Cook } from './minigames/kitchen/Cook';
import { ForestRun } from './minigames/forest/ForestRun';
import { ForestShop } from './minigames/forest/ForestShop';
import { HuntLookout } from './minigames/hunt/HuntLookout';
import { HuntShop } from './minigames/hunt/HuntShop';
import { PizzaMaker } from './minigames/pizza/PizzaMaker';
import { CowMilk } from './minigames/barnyard/CowMilk';
import { SheepShear } from './minigames/barnyard/SheepShear';
import { PigFeed } from './minigames/barnyard/PigFeed';
import { RabbitFeed } from './minigames/barnyard/RabbitFeed';
import { FishingBoat } from './minigames/fishing/FishingBoat';
import { Sawmill } from './minigames/sawmill/Sawmill';
import { IdleMill } from './minigames/idle/IdleMill';
import { School } from './minigames/school/School';
import { FirstLetter } from './minigames/school/grades/grade1/letters/FirstLetter';
import { SyllableCount } from './minigames/school/grades/grade1/syllables/SyllableCount';
import { BinSort } from './minigames/school/grades/grade1/syllables/BinSort';
import { SyllableMatch } from './minigames/school/grades/grade1/syllables/SyllableMatch';
import { WordChain } from './minigames/school/grades/grade1/syllables/WordChain';
import { SchoolSupplies } from './minigames/school/grades/grade1/words/SchoolSupplies';
import { Airport } from './minigames/airport/Airport';
import { SeaIsland } from './minigames/airport/SeaIsland';
import { RomeCamp } from './minigames/rome/RomeCamp';
import { Pottery } from './minigames/rome/Pottery';
import { Forge } from './minigames/rome/Forge';
import { Battlefield } from './minigames/rome/Battlefield';
import { TimePortal } from './minigames/time/TimePortal';
import { WestTown } from './minigames/west/WestTown';
import { GoldMine } from './minigames/west/gold/GoldMine';
import { GoldDig } from './minigames/west/gold/GoldDig';
import { GoldCart } from './minigames/west/gold/GoldCart';
import { GoldPan } from './minigames/west/gold/GoldPan';
import { GoldClaw } from './minigames/west/gold/GoldClaw';
import { OilField } from './minigames/west/OilField';
import { Bandits } from './minigames/west/Bandits';
import { BankRobbery } from './minigames/west/BankRobbery';
import { Jail } from './minigames/west/jail/Jail';
import { Stadium } from './minigames/stadium/Stadium';
import { Football } from './minigames/stadium/Football';
import { TableTennis } from './minigames/stadium/TableTennis';
import { Karate } from './minigames/stadium/Karate';
import { Hockey } from './minigames/stadium/Hockey';
import { Basketball } from './minigames/stadium/Basketball';
import { Baseball } from './minigames/stadium/Baseball';
import { League } from './minigames/stadium/League';
import { BaseballLeague } from './minigames/stadium/BaseballLeague';

/** Every scene, under the key it passes to `super(...)` (the class name). `main.ts` registers them in this order and
 *  `SceneKey` is the only type that may name a scene, so a typo in `stages.ts` fails `tsc`. */
export const scenes = {
  Boot, Title, GameSelect, StageMap, CrumbCatch, Transform, FeedMonster, CityHub, Checkout, PetShop, FarmShoot,
  SweetShop, FishShop, EggCollect, FishCut, OctopusCatch, Cook, ForestShop, ForestRun, PizzaMaker,
  CowMilk, SheepShear, PigFeed, RabbitFeed, HuntShop, HuntLookout,
  FishingBoat, Sawmill, IdleMill, Airport, SeaIsland,
  School, FirstLetter, SyllableCount, BinSort, SyllableMatch, WordChain, SchoolSupplies,
  RomeCamp, Pottery, Forge, Battlefield,
  TimePortal, WestTown, GoldMine, GoldDig, GoldCart, GoldPan, GoldClaw, OilField, Bandits, BankRobbery, Jail,
  Stadium, Football, TableTennis, Karate, Hockey, Basketball, Baseball, League, BaseballLeague,
};

export type SceneKey = keyof typeof scenes;
