/** Which pictures each scene needs. A scene loads its own before `create()` (`GameScene.preload()`), and only those
 *  not loaded yet, so the game starts without waiting for all of `src/art`. `sceneArt.test.ts` checks the lists
 *  against the texture names in the code. */
import { journeys, type JourneyId } from './stages';
import type { SceneKey } from '../scenes/registry';

/** Loaded by `Boot`: what the title screen and the shared HUD draw. No scene has to list these. */
export const SHARED_ART: readonly string[] = ['city-icon', 'button', 'coin', 'star'];

/** The signs and cards that show a journey's stages. */
const icons = (id: JourneyId): string[] => journeys[id].stages.map((s) => s.icon);

/** A bought pet that walks along, in any coat. */
const PETS = ['dog-*', 'hound-*', 'cat', 'bunny'];

/** File names in `src/art` without `.svg`. `*` stands for one word of a name, `**` for any rest of it. */
export const SCENE_ART: Record<Exclude<SceneKey, 'Boot'>, readonly string[]> = {
  Title: [],
  GameSelect: icons('city'),
  StageMap: [...icons('food'), ...icons('farm'), ...icons('octopus'), 'monster'],
  CityHub: [...icons('city'), ...PETS, 'boat', 'cow', 'customer', 'factory', 'fence', 'forest-pine', 'grass-tuft', 'hen',
    'hen-gold', 'lookout', 'person', 'pig', 'portal-swirl', 'sheep', 'stadium', 'tree', 'worker'],

  CrumbCatch: ['chicken-body', 'crumb', 'eyes-giggle', 'mouth-smile'],
  Transform: ['chef-hat', 'chicken-body', 'eyes-happy', 'eyes-surprised', 'mouth-smile', 'nugget'],
  FeedMonster: ['chef-hat', 'eyes-happy', 'monster', 'monster-mouth-*', 'mouth-smile', 'nugget', 'salad'],
  Checkout: ['apple', 'banana', 'belt', 'bread', 'cheese', 'customer', 'milk', 'scanner', 'worker'],
  PetShop: [...PETS, 'cage'],
  SweetShop: ['cake', 'cherry', 'cream', 'cupcake', 'sprinkles'],
  FishShop: ['fish', 'octopus', 'wrap'],
  FishCut: ['board', 'fish', 'knife', 'octopus'],
  OctopusCatch: ['octopus', 'rock'],
  Cook: ['garlic', 'lemon', 'octopus', 'oil', 'pot'],
  PizzaMaker: ['pizza-**'],
  FishingBoat: ['boat', 'cloud', 'fish', 'net-*', 'person', 'rock', 'sea-fish-small'],
  // The last five: what lies on the island it flies to, named in the logic both share.
  Airport: [...PETS, 'cloud', 'palm', 'plane', 'suitcase', 'ticket-seller', 'crab', 'octopus', 'sea-fish-small', 'shell', 'starfish'],
  SeaIsland: ['boat', 'cloud', 'crab', 'fish', 'octopus', 'palm', 'plane', 'sea-fish-small', 'shell', 'starfish'],

  FarmShoot: ['barn', 'blood-drop', 'blood-pool', 'cloud', 'crosshair', 'feather', 'fence', 'grass-tuft', 'hen',
    'hen-gold-*', 'hen-real-*', 'hill', 'hunter-*', 'pig', 'pig-real-*', 'tree'],
  EggCollect: ['basket', 'chick', 'egg', 'egg-gold', 'hen', 'nest'],
  CowMilk: ['cow', 'jug', 'milk'],
  SheepShear: ['basket', 'cloud', 'shears', 'sheep-shorn', 'tree', 'wool'],
  PigFeed: ['apple', 'basket', 'blood-drop', 'fence', 'ham', 'knife', 'pig'],
  RabbitFeed: ['basket', 'bunny', 'carrot', 'tree'],

  ForestShop: ['forest-gun**'],
  ForestRun: ['arctic-**', 'cave-**', 'forest-**', 'hell-**', 'bunny', 'cloud', 'crosshair', 'fireball', 'hill', 'rock', 'tree'],
  HuntShop: ['hunt-*', 'rifle'],
  HuntLookout: ['blood-drop', 'blood-pool', 'cloud', 'crosshair', 'deer-*', 'forest-pine', 'grass-tuft', 'hound-run-*-*',
    'hunt-*', 'lookout', 'rifle', 'tree'],

  Sawmill: ['cloud', 'forest-pine', 'log', 'mill-**', 'person', 'plank', 'tree', 'wood-*', 'worker'],
  IdleMill: [],

  Stadium: [...icons('stadium'), 'stadium'],
  Football: ['ball-soccer'],
  League: ['ball-soccer'],
  TableTennis: [],
  Karate: ['fireball'], // the fighters are drawn by the scene itself
  Hockey: [],
  Basketball: ['ball-basket', 'hooper-*'],
  Baseball: ['baseball', 'baseball-**'],
  BaseballLeague: ['ball-soccer', 'baseball-fielder'],

  School: ['school-**'],
  FirstLetter: [],
  SyllableCount: [],
  BinSort: [],
  SyllableMatch: [],
  WordChain: [],
  SchoolSupplies: [],

  TimePortal: ['portal-swirl', 'roman-helmet', 'west-sheriff'],
  RomeCamp: [...icons('rome'), 'person', 'portal-swirl', 'rome-army', 'rome-cypress', 'rome-forge', 'rome-pottery'],
  Pottery: ['rome-vase-*'],
  Forge: ['roman-sword', 'rome-furnace', 'rome-hammer'],
  Battlefield: ['roman-civilian', 'roman-enemy', 'roman-leader', 'roman-soldier', 'rome-cypress'],

  WestTown: [...icons('west'), 'person', 'portal-swirl', 'west-bandits', 'west-bank', 'west-cactus', 'west-gold', 'west-jail', 'west-oil'],
  GoldMine: ['west-cart', 'west-claw', 'west-miner', 'west-pan'],
  GoldDig: ['gold-nugget', 'rock', 'west-miner'],
  GoldCart: ['gold-nugget', 'west-cart', 'west-rock'],
  GoldPan: ['gold-nugget', 'west-pan'],
  GoldClaw: ['gold-nugget', 'west-claw', 'west-rock'],
  OilField: ['oil-derrick'],
  Bandits: ['west-bandit', 'west-lady'],
  BankRobbery: ['money-bag', 'west-guard', 'west-safe'],
  Jail: ['west-gold', 'west-guard'],
};

const toRegExp = (pattern: string): RegExp =>
  new RegExp(`^${pattern.split('**').map((part) => part.replaceAll('*', '[^-]+')).join('.*')}$`);

/** The names out of `all` that the patterns cover. */
export function matchArt(patterns: readonly string[], all: Iterable<string>): string[] {
  const res = patterns.map(toRegExp);
  return [...all].filter((name) => res.some((re) => re.test(name)));
}
