import { beforeEach, describe, expect, it } from 'vitest';
import { enterStage, prepareScene, startSolo,leaveMap, advanceFlow, bankStars, currentCatch, currentJourney, endSeries, hubScene, journeys, leaveSeries, progress, startJourney, startSeries, stageKey, starsEarned, totalStars, type JourneyId } from './stages';
import { artKeys } from '../test/art';
import { en } from '../i18n/en';

const ids = Object.keys(journeys) as JourneyId[];

describe('journey data', () => {
  it.each(ids)('%s: stage ids are unique', (id) => {
    const seen = journeys[id].stages.map((s) => s.id);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it.each(ids)('%s: every stage icon is an art file and every label is translated', (id) => {
    for (const s of journeys[id].stages) {
      expect(artKeys.has(s.icon), `${id}/${s.id} icon ${s.icon}`).toBe(true);
      expect(s.label in en, `${id}/${s.id} label ${s.label}`).toBe(true);
    }
  });

  it('every series stage points at a journey, and opens its map or its own hub', () => {
    for (const id of ids) {
      for (const s of journeys[id].stages) {
        if (!s.series) continue;
        expect(journeys[s.series], `${id}/${s.id}`).toBeDefined();
        expect(s.scene).toBe(journeys[s.series].hub ?? 'StageMap');
      }
    }
  });

});

describe('flow', () => {
  beforeEach(() => startJourney('farm'));

  it('a plain journey goes to its map until the last stage is done, then to the game list', () => {
    const n = journeys.farm.stages.length;
    for (progress.index = 0; progress.index < n; progress.index++) expect(advanceFlow()).toBe('StageMap');
    progress.index = n;
    expect(advanceFlow()).toBe('GameSelect');
  });

  it('a hub journey always returns to its hub', () => {
    startJourney('city');
    expect(hubScene()).toBe('CityHub');
    progress.index = 99;
    expect(advanceFlow()).toBe('CityHub');
  });

  it('a series runs on its own stages, then ends and returns to the hub', () => {
    startJourney('city');
    startSeries('farm');
    expect(currentJourney()).toBe(journeys.farm);
    expect(progress.sub).toBe('farm');
    expect(hubScene()).toBe('StageMap');
    progress.index = journeys.farm.stages.length - 1;
    expect(advanceFlow()).toBe('StageMap');
    progress.index = journeys.farm.stages.length;
    expect(advanceFlow()).toBe('CityHub');
    expect(progress.sub).toBeNull();
    expect(currentJourney()).toBe(journeys.city);
  });

  it('the stadium is a hub inside the town: every sport returns to it, and leaving puts the player at its door', () => {
    startJourney('city');
    expect(enterStage(journeys.city.stages.find((s) => s.id === 'stadium')!).scene).toBe('Stadium');
    expect(enterStage(journeys.stadium.stages[3]).scene).toBe('Hockey');
    expect(stageKey()).toBe('stadium:hockey');
    expect(advanceFlow()).toBe('Stadium');
    expect(progress.sub).toBe('stadium');
    leaveSeries('stadium');
    expect(hubScene()).toBe('CityHub');
    expect(progress.building).toBe('stadium');
  });

  it('the time portal asks where to go; the houses there return to their town, and leaving stands you by the portal', () => {
    startJourney('city');
    expect(enterStage(journeys.city.stages.find((s) => s.id === 'portal')!).scene).toBe('TimePortal');
    for (const [era, hub] of [['rome', 'RomeCamp'], ['west', 'WestTown']] as const) {
      startSeries(era);
      expect(hubScene()).toBe(hub);
      enterStage(journeys[era].stages[0]);
      expect(advanceFlow()).toBe(hub);
      leaveSeries('portal');
      expect(hubScene()).toBe('CityHub');
      expect(progress.building).toBe('portal');
    }
  });

  it('the map\'s back button leaves a series for the town, or for the list it was started from', () => {
    startJourney('city');
    startSeries('farm');
    expect(leaveMap()).toBe('CityHub');
    expect(progress.sub).toBeNull();

    startSolo(journeys.city.stages.find((s) => s.id === 'farm')!);
    expect(leaveMap()).toBe('GameSelect');

    startJourney('food');
    expect(leaveMap()).toBe('GameSelect');
  });

  it('leaving a series early goes back to the hub journey', () => {
    startJourney('city');
    startSeries('food');
    progress.index = 2;
    endSeries();
    expect(progress.sub).toBeNull();
    expect(progress.index).toBe(0);
  });

  it('the octopus series cuts octopus, then the shop choice applies again', () => {
    startJourney('city');
    progress.fish = 'fish';
    expect(currentCatch()).toBe('fish');
    startSeries('octopus');
    expect(currentCatch()).toBe('octopus');
    endSeries();
    expect(currentCatch()).toBe('fish');
  });

  it('startJourney resets where you are, but keeps the stars', () => {
    progress.earned = { 'city:pets': 3 }; progress.building = 'pets'; progress.fish = 'octopus';
    startJourney('farm');
    expect(progress).toMatchObject({ journey: 'farm', sub: null, index: 0, earned: { 'city:pets': 3 }, building: null, fish: 'fish' });
  });
});

describe('a stage played from the minigame list', () => {
  beforeEach(() => { progress.earned = {}; });
  const stage = (id: string) => journeys.city.stages.find((s) => s.id === id)!;

  it('starts the same scene as its door and returns to the list', () => {
    const to = startSolo(stage('cows'));
    expect(to).toEqual({ scene: 'CowMilk', data: undefined });
    expect(progress.solo).toBe(true);
    expect(hubScene()).toBe('GameSelect');
    expect(advanceFlow()).toBe('GameSelect');
    expect(stageKey()).toBe('city:cows');
  });

  it('plays a series with its own map, then returns to the list', () => {
    expect(startSolo(stage('farm')).scene).toBe('StageMap');
    expect(progress.sub).toBe('farm');
    expect(hubScene()).toBe('StageMap');
    progress.index = journeys.farm.stages.length;
    expect(advanceFlow()).toBe('GameSelect');
    expect(progress.sub).toBeNull();
  });

  it('keeps the stars won so far, because a rifle needs a total of them', () => {
    startJourney('city');
    progress.earned = { 'city:pets': 3, 'city:fish': 2 };
    startSolo(stage('lookout'));
    expect(totalStars()).toBe(5);
  });

  it('the lookout always opens its rifle shop first, from the door and from the list', () => {
    startJourney('city');
    expect(enterStage(stage('lookout')).scene).toBe('HuntShop');
    expect(startSolo(stage('lookout')).scene).toBe('HuntShop');
    expect(stage('lookout').scene).toBe('HuntLookout');
  });

  it('startJourney (the town) is not solo', () => {
    startSolo(stage('pets'));
    startJourney('city');
    expect(progress.solo).toBe(false);
    expect(hubScene()).toBe('CityHub');
  });

  it('enterStage is what a door does', () => {
    startJourney('city');
    expect(enterStage(stage('octopus')).scene).toBe('StageMap');
    expect(progress).toMatchObject({ building: 'octopus', sub: 'octopus' });
  });
});

describe('opening a scene from the dev address bar', () => {
  it('a city stage plays as from the minigame list', () => {
    prepareScene('PizzaMaker');
    expect(progress).toMatchObject({ building: 'pizza', solo: true, sub: null });
    expect(hubScene()).toBe('GameSelect');
  });

  it('a stage inside a series is set up in that series, with its data', () => {
    expect(prepareScene('Cook')).toBeUndefined();
    expect(stageKey()).toBe('octopus:cook');
    prepareScene('Hockey');
    expect(stageKey()).toBe('stadium:hockey');
    expect(hubScene()).toBe('Stadium');
    prepareScene('Forge');
    expect(stageKey()).toBe('rome:forge');
    expect(prepareScene('FarmShoot')).toBe(journeys.farm.stages[0].data);
  });

  it('any other scene starts in the town', () => {
    startSolo(journeys.city.stages[0]);
    prepareScene('ForestShop');
    expect(progress).toMatchObject({ journey: 'city', solo: false, building: null });
  });
});

describe('stars', () => {
  beforeEach(() => { progress.earned = {}; });
  it('keys a plain journey stage by its index, a hub stage by its door, and a series stage inside the series', () => {
    startJourney('farm');
    progress.index = 1;
    expect(stageKey()).toBe('farm:pigs');
    startJourney('city');
    progress.building = 'pets';
    expect(stageKey()).toBe('city:pets');
    startSeries('octopus');
    progress.index = 2;
    expect(stageKey()).toBe('octopus:cook');
  });

  it('banks the best result of a stage only, so replaying cannot inflate the total', () => {
    startJourney('city');
    progress.building = 'checkout';
    bankStars(2); bankStars(1); bankStars(2);
    expect(starsEarned('city', 'checkout')).toBe(2);
    bankStars(3);
    progress.building = 'sweets';
    bankStars(3);
    expect(totalStars()).toBe(6);
    bankStars(99);
    expect(starsEarned('city', 'sweets')).toBe(3);
  });
});
