/** What a game tells the rest about itself: the default export of its folder's `game.ts` (no Phaser there, so that the
 *  tests can read it; its scene classes are in `scenes.ts` next to it). `scenes/games.ts` finds them all. */
import type { GroupId, SceneKey } from './names';
import { addGroup, groups, inner, type Stage, type StageGroup } from './stages';
import { addArt, addPieces, type ArtList, type Pieces } from './sceneArt';

export interface Game<N extends SceneKey = SceneKey> {
  /** Every scene of the game and the pictures it draws (`sceneArt.ts`); `[]` if none of its own. */
  art: Record<N, ArtList>;
  /** The groups of stages the game owns: a stage map or a lobby. */
  groups?: Partial<Record<GroupId, StageGroup>>;
  /** The game's stages in the town: each has a building (`city/town.ts`, a spot with the same id). */
  town?: Stage[];
  /** Scenes that are opened from another screen of the game, not by a stage, mapped to that screen (for `?scene=`). */
  inner?: Record<string, SceneKey> & Partial<Record<N, SceneKey>>;
  /** Drawings that are loaded cut into pieces. */
  pieces?: Pieces;
}

export const defineGame = <N extends SceneKey>(game: Game<N>): Game<N> => game;

/** Any game, whatever its scenes are called. */
export type AnyGame = Omit<Game, 'art' | 'inner'> & { art: Record<string, ArtList>; inner?: Record<string, SceneKey> };

export function addGame(game: AnyGame): void {
  addArt(game.art);
  for (const [id, group] of Object.entries(game.groups ?? {}) as [GroupId, StageGroup][]) addGroup(id, group);
  groups.city.stages.push(...(game.town ?? []));
  Object.assign(inner, game.inner);
  if (game.pieces) addPieces(game.pieces);
}
