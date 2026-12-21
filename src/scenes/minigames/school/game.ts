/** The school: its lobby and the exercises. */
import { defineGame } from '../../../core/game';
import { allExercises } from './curriculum';

export type Scenes = 'School' | 'FirstLetter' | 'SyllableCount' | 'BinSort' | 'SyllableMatch' | 'WordChain' | 'SchoolSupplies';

declare module '../../../core/names' {
  interface SceneNames extends Record<Scenes, true> {}
  interface GroupNames { school: true }
}

export default defineGame<Scenes>({
  art: {
    School: ['school-**'],
    FirstLetter: [],
    SyllableCount: [],
    BinSort: [],
    SyllableMatch: [],
    WordChain: [],
    SchoolSupplies: [],
  },
  // Every exercise of every grade and course (curriculum.ts); the lobby is the School scene.
  groups: { school: { title: 'group.school', lobby: 'School', stages: allExercises() } },
  // The bottom of the town: grades, courses and exercises.
  town: [{ id: 'school', scene: 'School', icon: 'school-icon', label: 'stage.school', inside: ['school'] }],
});
