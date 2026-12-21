import type { Key } from '../i18n';
import type { SceneKey } from '../scenes/registry';
import type { Pet } from './profile';
import { newOuting, visit, type Place, type Visit } from './nav';
import { readSave, writeSave } from './save';
import { forestSave } from '../scenes/minigames/forest/forestSave';
import { allExercises } from '../scenes/minigames/school/curriculum';

/** `id` is unique within its group (the town places its buildings by it).
 *  `data`: what the stage's scene is opened with.
 *  `inside`: the groups whose stages are behind this door, and whose average stars are shown over it: a map of stages
 *  played in order (`scene: 'StageMap'`), a lobby where any is picked (the stadium, the school), or the time portal. */
export interface Stage { id: string; scene: SceneKey; icon: string; label: Key; data?: object; inside?: GroupId[] }

export type GroupId = 'food' | 'city' | 'farm' | 'octopus' | 'stadium' | 'school' | 'rome' | 'west';
export type { Pet };

/** `lobby`: the screen the group's stages are picked on, in any order (the town is one). A group without one is played
 *  in order on the `StageMap`. */
export interface StageGroup { title: Key; stages: Stage[]; lobby?: SceneKey }

/** The stages of the game, as data. Add a stage = add a scene + an entry here. */
export const groups: Record<GroupId, StageGroup> = {
  food: {
    title: 'group.food',
    stages: [
      { id: 'crumbs', scene: 'CrumbCatch', icon: 'chicken-body', label: 'stage.crumbs' },
      { id: 'poof', scene: 'Transform', icon: 'crumb', label: 'stage.poof' },
      { id: 'feed', scene: 'FeedMonster', icon: 'nugget', label: 'stage.feed' },
    ],
  },
  city: {
    title: 'group.city',
    lobby: 'CityHub',
    // Free roaming: the town (src/scenes/CityHub.ts) has one building per stage, any of them can be
    // entered at any time, in any order, any number of times.
    stages: [
      { id: 'checkout', scene: 'Checkout', icon: 'scanner', label: 'stage.checkout' },
      { id: 'pets', scene: 'PetShop', icon: 'cage', label: 'stage.pets' },
      { id: 'sweets', scene: 'SweetShop', icon: 'sweets-icon', label: 'stage.sweets' },
      { id: 'fish', scene: 'FishShop', icon: 'fish-icon', label: 'stage.fish' },
      { id: 'octopus', scene: 'StageMap', icon: 'octopus', label: 'group.octopus', data: { group: 'octopus' }, inside: ['octopus'] },
      { id: 'cut', scene: 'FishCut', icon: 'knife', label: 'stage.cut' },
      { id: 'pizza', scene: 'PizzaMaker', icon: 'pizza-icon', label: 'stage.pizza' },
      // Where the street ends: the stadium, with its own lobby of sports (groups.stadium)
      { id: 'stadium', scene: 'Stadium', icon: 'stadium-icon', label: 'stage.stadium', inside: ['stadium'] },
      // The school (bottom row, west): grades, courses and exercises (groups.school, src/scenes/minigames/school/)
      { id: 'school', scene: 'School', icon: 'school-icon', label: 'stage.school', inside: ['school'] },
      // The time portal (south row, west): TimePortal asks where to go, to one of those `inside` (groups.rome, groups.west)
      { id: 'portal', scene: 'TimePortal', icon: 'portal-icon', label: 'stage.portal', inside: ['rome', 'west'] },
      // Up the path north of the town:
      { id: 'forest', scene: 'ForestRun', icon: 'forest-icon', label: 'stage.forest' },
      // In the clearing by the path: the hunting lookout (it opens its rifle shop first, see openStage)
      { id: 'lookout', scene: 'HuntLookout', icon: 'lookout-icon', label: 'stage.lookout' },
      // Across the clearing from the lookout: the sawmill (chop, saw, make things, sell them)
      { id: 'mill', scene: 'Sawmill', icon: 'mill-icon', label: 'stage.mill' },
      // On the country road, between the town and the farm: the idle sawmill (experiment, docs/minigames/idle.md)
      { id: 'idle', scene: 'IdleMill', icon: 'mill-icon', label: 'stage.idle' },
      // Along the country road east of the town:
      { id: 'eggs', scene: 'EggCollect', icon: 'egg', label: 'stage.eggs' },
      { id: 'farm', scene: 'StageMap', icon: 'hen', label: 'stage.hunt', data: { group: 'farm' }, inside: ['farm'] },
      // The rest of the farm yard: the animals you milk, shear, feed and slaughter
      { id: 'cows', scene: 'CowMilk', icon: 'cow', label: 'stage.cows' },
      { id: 'sheep', scene: 'SheepShear', icon: 'sheep', label: 'stage.sheep' },
      { id: 'pigsty', scene: 'PigFeed', icon: 'pig', label: 'stage.pigsty' },
      { id: 'rabbits', scene: 'RabbitFeed', icon: 'bunny', label: 'stage.rabbits' },
      // The moored fishing boat at the south-east corner of the town:
      { id: 'boat', scene: 'FishingBoat', icon: 'boat-icon', label: 'stage.boat' },
      // On the country road, south side: the airport (a ticket costs coins) and the sea island it flies to
      { id: 'airport', scene: 'Airport', icon: 'airport-icon', label: 'stage.airport' },
      // Far west end of the bottom row:
      { id: 'food', scene: 'StageMap', icon: 'monster', label: 'group.food', data: { group: 'food' }, inside: ['food'] },
    ],
  },
  stadium: {
    title: 'group.stadium',
    lobby: 'Stadium',
    stages: [
      { id: 'football', scene: 'League', icon: 'ball-soccer', label: 'stage.football' },
      { id: 'tennis', scene: 'TableTennis', icon: 'paddle', label: 'stage.tennis' },
      { id: 'karate', scene: 'Karate', icon: 'karate-ready', label: 'stage.karate' },
      { id: 'hockey', scene: 'Hockey', icon: 'hockey-icon', label: 'stage.hockey' },
      { id: 'basketball', scene: 'Basketball', icon: 'ball-basket', label: 'stage.basketball' },
      { id: 'baseball', scene: 'BaseballLeague', icon: 'baseball', label: 'stage.baseball' },
    ],
  },
  // Every exercise of every grade and course (src/scenes/minigames/school/curriculum.ts); the lobby is the School scene.
  school: {
    title: 'group.school',
    lobby: 'School',
    stages: allExercises(),
  },
  rome: {
    title: 'group.rome',
    lobby: 'RomeCamp',
    stages: [
      { id: 'pottery', scene: 'Pottery', icon: 'amphora', label: 'stage.pottery' },
      { id: 'forge', scene: 'Forge', icon: 'roman-sword', label: 'stage.forge' },
      { id: 'army', scene: 'Battlefield', icon: 'roman-helmet', label: 'stage.army' },
    ],
  },
  west: {
    title: 'group.west',
    lobby: 'WestTown',
    stages: [
      { id: 'gold', scene: 'GoldMine', icon: 'gold-nugget', label: 'stage.gold' },
      { id: 'oil', scene: 'OilField', icon: 'oil-derrick', label: 'stage.oil' },
      { id: 'bandits', scene: 'Bandits', icon: 'west-bandit', label: 'stage.bandits' },
      { id: 'bank', scene: 'BankRobbery', icon: 'money-bag', label: 'stage.bank' },
      { id: 'jail', scene: 'Jail', icon: 'west-jail-icon', label: 'stage.jail' },
    ],
  },
  farm: {
    title: 'group.farm',
    stages: [
      { id: 'hens', scene: 'FarmShoot', icon: 'hen', label: 'stage.hens', data: { animals: ['hen'], goal: 10, speed: 1 } },
      { id: 'pigs', scene: 'FarmShoot', icon: 'pig', label: 'stage.pigs', data: { animals: ['pig'], goal: 10, speed: 1.3 } },
      { id: 'all', scene: 'FarmShoot', icon: 'hen-gold', label: 'stage.all', data: { animals: ['hen', 'pig'], goal: 15, speed: 1.6, gold: true } },
    ],
  },
  octopus: {
    title: 'group.octopus',
    stages: [
      { id: 'hunt', scene: 'OctopusCatch', icon: 'octopus', label: 'stage.hunt' },
      { id: 'cut', scene: 'FishCut', icon: 'knife', label: 'stage.cut', data: { catch: 'octopus' } },
      { id: 'cook', scene: 'Cook', icon: 'pot', label: 'stage.cook' },
      { id: 'munch', scene: 'FeedMonster', icon: 'salad', label: 'stage.munch', data: { food: 'salad', title: 'feed.monster' } },
    ],
  },
};

// ---------- stars ----------

function loadStars(): Record<string, number> {
  const raw = readSave('stars');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter((e): e is [string, number] => Number.isInteger(e[1]) && e[1] >= 1 && e[1] <= 3));
}

/** The most stars ever won in each stage, by `starKey()`: replaying a stage can only improve it. It is saved (the
 *  `stars` section), and only the reset clears it: stage and group ids must not change, or their stars are lost.
 *  Coins and the pet are not here (see `profile.ts`). */
export const earned: Record<string, number> = loadStars();

export function starKey(group: GroupId, stageId: string): string { return `${group}:${stageId}`; }

/** Record `stars` under `key` (only if better than before). No key: a scene that no stage names (`?scene=`). */
export function bankStars(key: string | undefined, stars: number): void {
  const won = Math.max(0, Math.min(3, Math.floor(stars)));
  if (!key || won <= (earned[key] ?? 0)) return;
  earned[key] = won;
  writeSave('stars', earned);
}

export function starsEarned(group: GroupId, stageId: string): number { return earned[starKey(group, stageId)] ?? 0; }

/** The average stars over a group's stages: what the group is worth as a whole. */
export function groupStars(group: GroupId): number {
  const { stages } = groups[group];
  return Math.round(stages.reduce((a, st) => a + starsEarned(group, st.id), 0) / stages.length);
}

/** Stars shown over a building of the town (0-3): the best won in its stage, or the average of what is `inside`. */
export function buildingStars(stage: Stage): number {
  if (!stage.inside) return starsEarned('city', stage.id);
  return Math.round(stage.inside.reduce((a, g) => a + groupStars(g), 0) / stage.inside.length);
}

export function totalStars(): number { return Object.values(earned).reduce((a, b) => a + b, 0); }

// ---------- opening stages ----------

/** Open a stage of `group` from a screen that is at `back`, and return where that leads: the one place the town, the
 *  lobbies and the minigame list use, so a stage plays the same from each. `won`: see `Visit`. */
export function openStage(group: GroupId, stage: Stage, back: Place, won?: Visit['won']): Place {
  visit({ back, won, stars: starKey(group, stage.id) });
  // First time at the forest gate: look at the weapons before going in.
  if (stage.id === 'forest' && forestSave.best === 0) return { scene: 'ForestShop' };
  // The lookout always starts at the rifle shop, which goes on to the hunt.
  if (stage.id === 'lookout') return { scene: 'HuntShop' };
  return { scene: stage.scene, data: stage.data };
}

/** The stage map of `group` with its first `done` stages behind the player. */
export function mapAt(group: GroupId, done: number): Place { return { scene: 'StageMap', data: { group, done } }; }

/** "Go!" on a stage map: the next stage. Winning it moves the map on, and after the last one leaves the map too. */
export function openFromMap(group: GroupId, done: number): Place {
  const { stages } = groups[group];
  return openStage(group, stages[done], mapAt(group, done), done + 1 < stages.length ? mapAt(group, done + 1) : 'further');
}

/** Games a screen other than a lobby opens (the gold mine's ways, a league's match), by the screen they return to. */
const INNER: Partial<Record<SceneKey, SceneKey>> = {
  GoldDig: 'GoldMine', GoldCart: 'GoldMine', GoldPan: 'GoldMine', GoldClaw: 'GoldMine', Football: 'League', Baseball: 'BaseballLeague',
};

/** For the dev server's `?scene=<SceneKey>`: set the trail up as if the player had gone there, so that winning and ◀
 *  lead somewhere sensible, and return the `data` the scene is opened with. A scene that several stages share gets the
 *  first; a stage behind a door of the town is reached through that door, from the minigame list. */
export function prepareScene(scene: string): object | undefined {
  newOuting();
  const fromList = (door: Stage): Place => openStage('city', door, { scene: 'GameSelect' });
  const own = groups.city.stages.find((s) => s.scene === scene);
  if (own) {
    fromList(own);
    return own.data;
  }
  for (const group of Object.keys(groups) as GroupId[]) {
    const { stages, lobby } = groups[group];
    const index = stages.findIndex((s) => s.scene === scene);
    const door = groups.city.stages.find((s) => s.inside?.includes(group));
    if (index < 0 || !door) continue;
    const stage = stages[index];
    fromList(door);
    if (lobby) openStage(group, stage, { scene: lobby, data: { door: stage.id } });
    else openFromMap(group, index);
    return stage.data;
  }
  const parent = INNER[scene as SceneKey];
  if (parent) visit({ back: { scene: parent } });
  return undefined;
}
