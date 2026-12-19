import type { Course } from '../../../curriculum';

// Exercise ids are unique in the whole school: `<grade>-<course>-<name>`.
export const slovene: Course = {
  id: 'slovene',
  label: 'school.course.slovene',
  icon: 'school-book',
  exercises: [
    { id: 'g1-slovene-first-letter', scene: 'FirstLetter', icon: 'school-abc', label: 'school.g1.slovene.firstLetter' },
  ],
};
