import type { Key } from '../i18n';
import type { GroupId, SceneKey } from './names';
import type { Pet } from './profile';
import { newOuting, visit, type Place, type Visit } from './nav';
import { readSave, writeSave } from './save';

/** `id` is unique within its group (the town places its buildings by it).
 *  `data`: what the stage's scene is opened with.
 *  `via`: a screen to open first, when it names one (a shop before the game, which it leads on to).
 *  `inside`: the groups whose stages are behind this door, and whose average stars are shown over it: a map of stages
 *  played in order (`scene: 'StageMap'`), a lobby where any is picked (the stadium, the school), or the time portal. */
export interface Stage {
  id: string; scene: SceneKey; icon: string; label: Key; data?: object; inside?: GroupId[];
  via?: () => SceneKey | undefined;
}

export type { GroupId, Pet };

/** `lobby`: the screen the group's stages are picked on, in any order (the town is one). A group without one is played
 *  in order on the `StageMap`. */
export interface StageGroup { title: Key; stages: Stage[]; lobby?: SceneKey }

/** The stages of the game, as data: each game declares its own (`game.ts`), and `scenes/games.ts` collects them. */
export const groups = {} as Record<GroupId, StageGroup>;

export function addGroup(id: GroupId, group: StageGroup): void {
  if (groups[id]) throw new Error(`two games have a group ${id}`);
  groups[id] = group;
}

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
  const first = stage.via?.();
  return first ? { scene: first } : { scene: stage.scene, data: stage.data };
}

/** The stage map of `group` with its first `done` stages behind the player. */
export function mapAt(group: GroupId, done: number): Place { return { scene: 'StageMap', data: { group, done } }; }

/** "Go!" on a stage map: the next stage. Winning it moves the map on, and after the last one leaves the map too. */
export function openFromMap(group: GroupId, done: number): Place {
  const { stages } = groups[group];
  return openStage(group, stages[done], mapAt(group, done), done + 1 < stages.length ? mapAt(group, done + 1) : 'further');
}

/** Games a screen other than a lobby opens (the gold mine's ways, a league's match), by the screen they return to. */
export const inner: Partial<Record<SceneKey, SceneKey>> = {};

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
  const parent = inner[scene as SceneKey];
  if (parent) visit({ back: { scene: parent } });
  return undefined;
}
