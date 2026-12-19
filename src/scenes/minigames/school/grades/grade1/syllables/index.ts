import type { Course } from '../../../curriculum';

// Phonological awareness: hearing the syllables of a spoken word (the workbook's pages on clapping, long and short
// words, same start, same end and the word chain). Ids are unique in the whole school: `<grade>-<course>-<name>`.
export const syllables: Course = {
  id: 'syllables',
  label: 'school.course.syllables',
  icon: 'school-syllables',
  exercises: [
    { id: 'g1-syllables-clap', scene: 'SyllableCount', icon: 'school-clap', label: 'school.g1.syllables.clap', data: { mode: 'clap' } },
    { id: 'g1-syllables-die', scene: 'SyllableCount', icon: 'school-die', label: 'school.g1.syllables.die', data: { mode: 'die' } },
    { id: 'g1-syllables-length', scene: 'BinSort', icon: 'school-long-short', label: 'school.g1.syllables.length', data: { kind: 'length' } },
    { id: 'g1-syllables-start', scene: 'SyllableMatch', icon: 'school-same-start', label: 'school.g1.syllables.start', data: { part: 'start' } },
    { id: 'g1-syllables-end', scene: 'SyllableMatch', icon: 'school-same-end', label: 'school.g1.syllables.end', data: { part: 'end' } },
    { id: 'g1-syllables-chain', scene: 'WordChain', icon: 'school-chain', label: 'school.g1.syllables.chain' },
  ],
};
