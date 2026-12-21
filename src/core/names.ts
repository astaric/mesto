/** The names games are known by. `core/` knows none of the games, so each game adds its own names to these interfaces in
 *  its `game.ts`; a name that no game declares fails `tsc`:
 *
 *      declare module '../../../core/names' {
 *        interface SceneNames extends Record<Scenes, true> {}
 *      }
 */

/** Scene keys (the class names). */
export interface SceneNames { Boot: true }
export type SceneKey = keyof SceneNames;

/** Stage groups. */
export interface GroupNames { city: true }
export type GroupId = keyof GroupNames;

/** Keys of the games' text (`i18n/`). */
export interface TextKeys {}

/** Sections of the save (`save.ts`) that are younger than the old keys: a new game's saved values go under one. */
export interface SaveSections { stars: true }
