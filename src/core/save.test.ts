import { beforeEach, describe, expect, it, vi } from 'vitest';

// The saves are read when their modules are first imported, so each test sets the storage up and then imports fresh
// copies, as a reload of the page does.
async function open() {
  vi.resetModules();
  return {
    save: await import('./save'),
    reset: await import('./reset'),
    stages: await import('./stages'),
    profile: await import('./profile'),
    forest: await import('../scenes/minigames/forest/forestSave'),
    hunt: await import('../scenes/minigames/hunt/huntSave'),
    mill: await import('../scenes/minigames/sawmill/millSave'),
    idle: await import('../scenes/minigames/idle/idleSave'),
    football: await import('../scenes/minigames/stadium/footballSave'),
    baseball: await import('../scenes/minigames/stadium/baseballSave'),
    menu: await import('../scenes/minigames/pizzaRotation'),
    shelf: await import('../scenes/minigames/pizzaShelf'),
    rome: await import('../scenes/minigames/rome/romeSave'),
    jail: await import('../scenes/minigames/west/jail/jailSave'),
  };
}

/** Everything every game has loaded, as plain data. */
function loaded(g: Awaited<ReturnType<typeof open>>) {
  return structuredClone({
    profile: g.profile.profile, forest: g.forest.forestSave, hunt: g.hunt.huntSave, mill: g.mill.millSave,
    idle: g.idle.idleSave, football: g.football.footballSave, baseball: g.baseball.baseballSave,
    menu: [...g.menu.loadRotation()], shelf: g.shelf.loadArrangement(), rome: g.rome.romeSave, room: g.jail.readRoom(),
  });
}

const json = JSON.stringify;
/** A device from before there was one save: every key as the game wrote it then. */
async function oldDevice(): Promise<Record<string, string>> {
  localStorage.clear();
  const { shelf } = await open();
  const tins = shelf.loadArrangement();
  shelf.swapPlaces(tins, 0, 1);
  return {
    lang: 'en',
    profile: json({ coins: 640, pet: 'hound', petOwned: true, color: 'white', owned: ['cat', 'hound-white'] }),
    'forest-save': json({ owned: ['pistol', 'shotgun'], weapon: 'shotgun', best: 120, runs: 4 }),
    'forest-best': '300',
    'hunt-save': json({ owned: ['rifle', 'scope'], weapon: 'scope' }),
    'mill-save': json({ logs: 3, planks: 8, sold: 12 }),
    'idle-save': json({ level: 41, planterLevel: 2, forkliftLevel: 3, truckLevel: 4, deliveryLevel: 2, debarkerLevel: 5, machines: [{ row: 1, slot: 1, level: 9 }] }),
    'football-save': json({ owned: ['a', 'b'], beaten: 3 }),
    'baseball-save': json({ owned: ['c'], beaten: 1 }),
    'pizza-menu': json(['margherita']),
    'pizza-tins': json(tins),
    'rome-save': json({ soldiers: 55, beaten: [0, 1], sizes: [30, 40] }),
    'jail-save': '3',
  };
}
function put(items: Record<string, string>): void {
  localStorage.clear();
  for (const [key, value] of Object.entries(items)) localStorage.setItem(key, value);
}
const stored = (): Record<string, string> => Object.fromEntries(Object.entries(localStorage));

describe('taking over the old keys', () => {
  beforeEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

  it('loads an old device as it was, and leaves its old keys alone', async () => {
    const old = await oldDevice();
    put(old);
    const got = loaded(await open());
    expect(got.profile).toEqual({ coins: 640, pet: 'hound', petOwned: true, color: 'white', owned: ['cat', 'hound-white'] });
    expect(got.forest).toEqual({ owned: ['pistol', 'shotgun'], weapon: 'shotgun', best: 300, runs: 4 });
    expect(got.hunt).toEqual({ owned: ['rifle', 'scope'], weapon: 'scope' });
    expect(got.mill).toMatchObject({ logs: 3, planks: 8, sold: 12 });
    expect(got.idle).toMatchObject({ level: 41, debarkerLevel: 5, machines: [{ row: 1, slot: 1, level: 9 }] });
    expect(got.football).toEqual({ owned: ['a', 'b'], beaten: 3 });
    expect(got.baseball).toEqual({ owned: ['c'], beaten: 1 });
    expect(got.menu).not.toContain('margherita');
    expect(got.shelf).toEqual(JSON.parse(old['pizza-tins']));
    expect(got.rome).toMatchObject({ soldiers: 55, beaten: [0, 1] });
    expect(got.room).toBe(3);
    expect(stored()).toMatchObject(old);
    expect(JSON.parse(stored().save).version).toBe(1);
  });

  it('loads the same from the new save alone', async () => {
    put(await oldDevice());
    const first = loaded(await open());
    const { save } = stored();
    put({ save });
    expect(loaded(await open())).toEqual(first);
  });

  it('takes over the older shapes: the forest record on its own and the coins the forest kept', async () => {
    put({ 'forest-best': '250' });
    expect((await open()).forest.forestSave).toEqual({ owned: ['pistol'], weapon: 'pistol', best: 250, runs: 0 });
    put({ 'forest-save': json({ coins: 33, best: 10 }) });
    const g = await open();
    expect(g.profile.profile.coins).toBe(33);
    g.forest.saveForest(); // the forest writes its section without the coins: they are in the wallet by now
    expect((await open()).profile.profile.coins).toBe(33);
    put({ profile: json({ coins: 2 }), 'forest-save': json({ coins: 33 }) });
    expect((await open()).profile.profile.coins).toBe(2);
  });

  it('takes over the readable keys when another one is garbled', async () => {
    put({ profile: '{nope', 'hunt-save': json({ owned: ['scope'], weapon: 'scope' }) });
    const g = await open();
    expect(g.hunt.huntSave.weapon).toBe('scope');
    expect(g.profile.profile.coins).toBe(0);
  });

  it('writes nothing on a new device', async () => {
    loaded(await open());
    expect(stored()).toEqual({});
  });

  it('loses nothing when the save cannot be written, and takes over again the next time', async () => {
    const old = await oldDevice();
    put(old);
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    const g = await open();
    expect(g.profile.profile.coins).toBe(640);
    g.profile.earn(1);
    expect(stored()).toEqual(old);
    full.mockRestore();
    expect((await open()).profile.profile.coins).toBe(640);
    expect(stored().save).toBeDefined();
  });

  it('the save wins over old keys once there is one', async () => {
    put({ profile: json({ coins: 5 }) });
    (await open()).profile.earn(10);
    expect((await open()).profile.profile.coins).toBe(15);
    localStorage.setItem('profile', json({ coins: 999 }));
    expect((await open()).profile.profile.coins).toBe(15);
  });

  it('keeps the sections and version it does not know', async () => {
    put({ save: json({ version: 2, later: { a: 1 }, profile: { coins: 4 } }) });
    (await open()).profile.earn(1);
    expect(JSON.parse(stored().save)).toMatchObject({ version: 2, later: { a: 1 }, profile: { coins: 5 } });
  });

  it('the reset erases the save and the old keys, so nothing comes back', async () => {
    put(await oldDevice());
    const g = await open();
    g.profile.earn(1);
    g.reset.resetProgress();
    expect(stored()).toEqual({ lang: 'en' });
    expect((await open()).profile.profile.coins).toBe(0);
  });
});

describe('stars', () => {
  beforeEach(() => localStorage.clear());

  it('survive a reload, pressing Play and the minigame list', async () => {
    let g = (await open()).stages;
    g.startJourney('city');
    g.progress.building = 'checkout';
    g.bankStars(3);
    g = (await open()).stages;
    expect(g.totalStars()).toBe(3);
    g.startJourney('city'); // the title screen's Play
    g.startSolo(g.journeys.city.stages.find((s) => s.id === 'lookout')!);
    g.prepareScene('Cook');
    expect(g.totalStars()).toBe(3);
    g.bankStars(2);
    expect((await open()).stages.totalStars()).toBe(5);
    expect((await open()).stages.starsEarned('city', 'checkout')).toBe(3);
  });

  it('drops garbled entries', async () => {
    put({ save: json({ version: 1, stars: { 'city:pets': 2, 'city:fish': 7, 'city:cut': 'x', 'city:egg': 0 } }) });
    expect((await open()).stages.progress.earned).toEqual({ 'city:pets': 2 });
    put({ save: json({ version: 1, stars: [3] }) });
    expect((await open()).stages.totalStars()).toBe(0);
  });
});
