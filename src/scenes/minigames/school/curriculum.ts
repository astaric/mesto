// The school as data (no Phaser): grades hold courses, courses hold exercises, an exercise is a normal `Stage`.
// The `school` journey's stages are all the exercises, so stars and the way back to the school work as for any stage.
// To add material see `.claude/skills/school/SKILL.md`.
import type { Key } from '../../../i18n';
import type { Stage } from '../../../core/stages';
import { grade1 } from './grades/grade1';

export interface Course { id: string; label: Key; icon: string; exercises: Stage[] }
export interface Grade { id: string; label: Key; courses: Course[] }

export const grades: Grade[] = [grade1];

export function allExercises(): Stage[] {
  return grades.flatMap((g) => g.courses.flatMap((c) => c.exercises));
}

/** The most coins one exercise pays. */
export const MAX_COINS = 5;

/** Coins for a finished exercise by its stars (index = stars): 5 for a clean one. */
export const SCHOOL_PAYOUT: readonly [number, number, number, number] = [0, 1, 3, MAX_COINS];

export function schoolCoins(stars: number): number {
  return SCHOOL_PAYOUT[Math.max(0, Math.min(3, Math.floor(stars)))];
}

/** Where the player is inside the school, kept while an exercise runs so that the way back lands on the same list. */
export const schoolNav: { grade: string | null; course: string | null } = { grade: null, course: null };
