import type { Grade } from '../../curriculum';
import { letters } from './letters';
import { syllables } from './syllables';
import { words } from './words';

export const grade1: Grade = { id: 'grade1', label: 'school.grade1', courses: [letters, syllables, words] };
