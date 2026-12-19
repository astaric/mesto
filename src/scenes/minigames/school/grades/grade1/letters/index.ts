import type { Course } from '../../../curriculum';

// Exercise ids are unique in the whole school: `<grade>-<course>-<name>`.
export const letters: Course = {
  id: 'letters',
  label: 'school.course.letters',
  icon: 'school-book',
  exercises: [
    { id: 'g1-slovene-first-letter', scene: 'FirstLetter', icon: 'school-abc', label: 'school.g1.slovene.firstLetter' },
  ],
};
