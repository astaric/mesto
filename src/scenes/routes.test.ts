// The ways through the game as a player walks them: which screen comes next, where you stand on it and which stage's
// stars are won. `Player` is the only part that knows how the scenes go about it; it does what their buttons do.
import { beforeEach, describe, expect, it } from 'vitest';
import { bankStars, earned as stars, groups, openFromMap, openStage, prepareScene, starsEarned, type GroupId } from '../core/stages';
import './games';
import { leave, newOuting, playing, visit, type Place } from '../core/nav';
import { outing, type Catch } from './minigames/kitchen/outing';
import type { SceneKey } from '../core/names';
import { forestSave } from './minigames/forest/forestSave';

const stageOf = (group: GroupId, id: string) => groups[group].stages.find((s) => s.id === id)!;

class Player {
  private at: Place = { scene: 'Title' };

  get scene(): string { return this.at.scene; }
  get data(): object | undefined { return this.at.data; }
  private get passed(): { door?: string; group?: GroupId; done?: number; catch?: Catch } { return this.at.data ?? {}; }

  /** Title: Play. */
  play(): void { newOuting(); this.at = { scene: 'CityHub' }; }
  /** Title: Minigames. */
  minigames(): void { this.at = { scene: 'GameSelect' }; }
  /** A card of the minigame list. */
  pick(id: string): void { newOuting(); this.at = openStage('city', stageOf('city', id), { scene: 'GameSelect' }); }
  /** Walk into a door of the town. */
  door(id: string): void { this.at = openStage('city', stageOf('city', id), { scene: 'CityHub', data: { door: id } }); }
  /** A card of a lobby, or a house beyond the portal. */
  card(group: GroupId, id: string): void {
    const house = group === 'rome' || group === 'west';
    this.at = openStage(group, stageOf(group, id), { scene: this.at.scene, data: house ? { door: id } : undefined });
  }
  /** A card of the time portal. */
  era(id: 'rome' | 'west'): void { this.at = { scene: groups[id].lobby! }; }
  /** "Go!" on a stage map. */
  go(): void { this.at = openFromMap(this.passed.group!, this.done); }
  /** A screen leading on without coming back: shop to game, plane to island. A way to get gold and a league match are
   *  opened from their screen, which they come back to. */
  on(to: string): void {
    const scene = to as SceneKey;
    if (this.scene === 'GoldMine' || this.scene === 'League' || this.scene === 'BaseballLeague') visit({ back: { scene: this.at.scene } });
    this.at = { scene };
  }

  /** The stage is won. */
  win(n = 3): void {
    bankStars(playing(), n);
    this.at = leave(true);
  }

  /** The ◀ button. */
  back(): void { this.at = leave(false); }

  /** Dev server: `?scene=`. */
  url(scene: string): void { this.at = { scene: scene as SceneKey, data: prepareScene(scene) }; }

  /** The door you stand at in the town or in a camp beyond the portal (undefined: the start). */
  get atDoor(): string | undefined { return this.passed.door; }
  /** Stages done on a stage map. */
  get done(): number { return this.passed.done ?? 0; }
  /** What FishCut is about to cut. */
  get catch(): string { return this.passed.catch ?? outing.fish; }
  buyFish(kind: Catch): void { outing.fish = kind; }
}

let p: Player;
const earned = () => ({ ...stars });

beforeEach(() => {
  localStorage.clear();
  newOuting();
  for (const key of Object.keys(stars)) delete stars[key];
  forestSave.best = 0;
  p = new Player();
});

describe('the town', () => {
  beforeEach(() => p.play());

  it('starts at its start', () => {
    expect(p.scene).toBe('CityHub');
    expect(p.atDoor).toBeUndefined();
  });

  it('finishing a stage comes back to its door and keeps its stars', () => {
    p.door('cows');
    expect(p.scene).toBe('CowMilk');
    p.win(2);
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'cows']);
    expect(earned()).toEqual({ 'city:cows': 2 });
  });

  it('◀ comes back to the door and wins nothing', () => {
    p.door('checkout');
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'checkout']);
    expect(earned()).toEqual({});
  });

  it('the forest shows its weapons first until there is a record', () => {
    p.door('forest');
    expect(p.scene).toBe('ForestShop');
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'forest']);
    p.door('forest');
    p.on('ForestRun');
    p.on('ForestShop');
    p.on('ForestRun');
    p.win(1);
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'forest']);
    expect(earned()).toEqual({ 'city:forest': 1 });
    forestSave.best = 10;
    p.door('forest');
    expect(p.scene).toBe('ForestRun');
  });

  it('the lookout goes through its rifle shop', () => {
    p.door('lookout');
    expect(p.scene).toBe('HuntShop');
    p.on('HuntLookout');
    p.win(3);
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'lookout']);
    expect(earned()).toEqual({ 'city:lookout': 3 });
  });

  it('the flight to the island is one visit to the airport', () => {
    p.door('airport');
    p.on('SeaIsland');
    p.win(3);
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'airport']);
    expect(earned()).toEqual({ 'city:airport': 3 });
  });

  it('the cut house cuts what was bought in the fish shop, until the next Play', () => {
    p.door('cut');
    expect(p.catch).toBe('fish');
    p.back();
    p.door('fish');
    p.buyFish('octopus');
    p.win();
    p.door('cut');
    expect(p.catch).toBe('octopus');
    p.play();
    p.door('cut');
    expect(p.catch).toBe('fish');
  });
});

describe('the minigame list', () => {
  beforeEach(() => p.minigames());

  it('a stage returns to the list, finished or left', () => {
    p.pick('pets');
    expect(p.scene).toBe('PetShop');
    p.win();
    expect(p.scene).toBe('GameSelect');
    p.pick('lookout');
    expect(p.scene).toBe('HuntShop');
    p.on('HuntLookout');
    p.back();
    expect(p.scene).toBe('GameSelect');
    expect(earned()).toEqual({ 'city:pets': 3 });
  });

  it('a lobby is left to the list', () => {
    for (const id of ['stadium', 'school', 'portal']) {
      p.pick(id);
      p.back();
      expect(p.scene, id).toBe('GameSelect');
    }
  });

  it('a stage map shows its map and ends at the list', () => {
    p.pick('farm');
    expect([p.scene, p.done]).toEqual(['StageMap', 0]);
    p.go(); p.win();
    expect([p.scene, p.done]).toEqual(['StageMap', 1]);
    p.go(); p.win();
    p.go(); p.win();
    expect(p.scene).toBe('GameSelect');
  });

  it('a stage map map is left to the list', () => {
    p.pick('food');
    p.go(); p.back();
    expect(p.scene).toBe('StageMap');
    p.back();
    expect(p.scene).toBe('GameSelect');
  });

  it('forgets the fish bought before', () => {
    p.play();
    p.buyFish('octopus');
    p.minigames();
    p.pick('cut');
    expect(p.catch).toBe('fish');
  });
});

describe('a stage map behind a door of the town', () => {
  beforeEach(() => { p.play(); p.door('octopus'); });

  it('is played in order on its map and returns to its house', () => {
    const scenes: string[] = [];
    for (let i = 0; i < 4; i++) {
      expect([p.scene, p.done]).toEqual(['StageMap', i]);
      p.go();
      scenes.push(p.scene);
      if (p.scene === 'FishCut') expect(p.catch).toBe('octopus');
      if (p.scene === 'FeedMonster') expect(p.data).toMatchObject({ food: 'salad' });
      p.win(i === 0 ? 1 : 3);
    }
    expect(scenes).toEqual(['OctopusCatch', 'FishCut', 'Cook', 'FeedMonster']);
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'octopus']);
    expect(earned()).toEqual({ 'octopus:hunt': 1, 'octopus:cut': 3, 'octopus:cook': 3, 'octopus:munch': 3 });
  });

  it('◀ in a stage goes to the map where it was, ◀ on the map to the town', () => {
    p.go(); p.win();
    p.go(); p.back();
    expect([p.scene, p.done]).toEqual(['StageMap', 1]);
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'octopus']);
  });

  it('starts over the next time', () => {
    p.go(); p.win();
    p.back();
    p.door('octopus');
    expect([p.scene, p.done]).toEqual(['StageMap', 0]);
  });

  it('passes each stage its data', () => {
    p.back();
    p.door('farm');
    p.go();
    expect([p.scene, p.data]).toEqual(['FarmShoot', groups.farm.stages[0].data]);
  });
});

describe('lobbies', () => {
  beforeEach(() => p.play());

  it('a sport returns to the stadium, the stadium to its door', () => {
    p.door('stadium');
    p.card('stadium', 'hockey');
    p.win(2);
    expect(p.scene).toBe('Stadium');
    p.card('stadium', 'karate');
    p.back();
    expect(p.scene).toBe('Stadium');
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'stadium']);
    expect(earned()).toEqual({ 'stadium:hockey': 2 });
  });

  it.each([['football', 'League', 'Football'], ['baseball', 'BaseballLeague', 'Baseball']])('a %s match returns to its league', (id, league, match) => {
    p.door('stadium');
    p.card('stadium', id);
    expect(p.scene).toBe(league);
    p.on(match);
    p.back();
    expect(p.scene).toBe(league);
    p.on(match);
    p.win(2);
    expect(p.scene).toBe(league);
    p.back();
    expect(p.scene).toBe('Stadium');
    expect(earned()).toEqual({ [`stadium:${id}`]: 2 });
  });

  it('an exercise returns to the school, the school to its door', () => {
    const exercise = groups.school.stages[0];
    p.door('school');
    p.card('school', exercise.id);
    expect(p.scene).toBe(exercise.scene);
    p.win(3);
    expect(p.scene).toBe('School');
    p.card('school', exercise.id);
    p.back();
    expect(p.scene).toBe('School');
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'school']);
    expect(earned()).toEqual({ [`school:${exercise.id}`]: 3 });
  });

  it.each([['rome', 'RomeCamp', 'forge'], ['west', 'WestTown', 'oil']] as const)('%s: its houses return to the camp, ◀ to the portal door in town', (era, camp, house) => {
    p.door('portal');
    expect(p.scene).toBe('TimePortal');
    p.era(era);
    expect([p.scene, p.atDoor]).toEqual([camp, undefined]);
    p.card(era, house);
    p.win(2);
    expect([p.scene, p.atDoor]).toEqual([camp, house]);
    p.card(era, house);
    p.back();
    expect([p.scene, p.atDoor]).toEqual([camp, house]);
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'portal']);
    expect(earned()).toEqual({ [`${era}:${house}`]: 2 });
  });

  it('◀ in the portal goes to its door', () => {
    p.door('portal');
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', 'portal']);
  });

  it('a way to get gold returns to the mine, the mine to the camp', () => {
    p.door('portal');
    p.era('west');
    p.card('west', 'gold');
    expect(p.scene).toBe('GoldMine');
    p.on('GoldDig');
    p.back();
    expect(p.scene).toBe('GoldMine');
    p.on('GoldPan');
    p.win(3);
    expect(p.scene).toBe('GoldMine');
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['WestTown', 'gold']);
    expect(earned()).toEqual({ 'west:gold': 3 });
  });
});

describe('?scene=', () => {
  it('a town stage is played as from the list', () => {
    p.url('PizzaMaker');
    p.win(1);
    expect(p.scene).toBe('GameSelect');
    expect(earned()).toEqual({ 'city:pizza': 1 });
  });

  it('a stage on a map continues there', () => {
    p.url('Cook');
    p.win(2);
    expect([p.scene, p.done]).toEqual(['StageMap', 3]);
    expect(earned()).toEqual({ 'octopus:cook': 2 });
    p.back();
    expect(p.scene).toBe('GameSelect');
  });

  it('the map opens on the first one of the town', () => {
    p.url('StageMap');
    p.go();
    expect(p.scene).toBe('OctopusCatch');
  });

  it('a shared scene gets its first stage and data', () => {
    p.url('FarmShoot');
    expect(p.data).toBe(groups.farm.stages[0].data);
  });

  it.each([['Hockey', 'Stadium', 'stadium:hockey'], ['League', 'Stadium', 'stadium:football'], ['Forge', 'RomeCamp', 'rome:forge'],['Jail', 'WestTown', 'west:jail']])('%s returns to %s, then the list', (scene, lobby, key) => {
    p.url(scene);
    p.win(2);
    expect(p.scene).toBe(lobby);
    expect(starsEarned(...(key.split(':') as [GroupId, string]))).toBe(2);
    p.back();
    expect(p.scene).toBe('GameSelect');
  });

  it('a lobby is left to the list', () => {
    p.url('Stadium');
    p.back();
    expect(p.scene).toBe('GameSelect');
  });

  it.each(['HuntShop', 'ForestShop', 'SeaIsland'])('%s, which no stage names, leaves to the town', (scene) => {
    p.url(scene);
    p.back();
    expect([p.scene, p.atDoor]).toEqual(['CityHub', undefined]);
  });

  it.each([['GoldDig', 'GoldMine'], ['Football', 'League']])('%s returns to %s, then the town', (scene, parent) => {
    p.url(scene);
    p.back();
    expect(p.scene).toBe(parent);
    p.back();
    expect(p.scene).toBe('CityHub');
  });
});
