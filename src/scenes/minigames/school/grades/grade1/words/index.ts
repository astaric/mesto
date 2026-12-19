import type { Course } from '../../../curriculum';

export const words: Course = {
  id: 'words',
  label: 'school.course.words',
  icon: 'school-words',
  exercises: [
    { id: 'g1-words-supplies', scene: 'SchoolSupplies', icon: 'school-supplies', label: 'school.g1.words.supplies' },
    { id: 'g1-words-formal', scene: 'BinSort', icon: 'school-formal', label: 'school.g1.words.formal', data: { kind: 'formal' } },
  ],
};
