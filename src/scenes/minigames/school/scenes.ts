import type { SceneClass } from '../../registry';
import type { Scenes } from './game';
import { School } from './School';
import { FirstLetter } from './grades/grade1/letters/FirstLetter';
import { SyllableCount } from './grades/grade1/syllables/SyllableCount';
import { BinSort } from './grades/grade1/syllables/BinSort';
import { SyllableMatch } from './grades/grade1/syllables/SyllableMatch';
import { WordChain } from './grades/grade1/syllables/WordChain';
import { SchoolSupplies } from './grades/grade1/words/SchoolSupplies';

export default { School, FirstLetter, SyllableCount, BinSort, SyllableMatch, WordChain, SchoolSupplies } satisfies Record<Scenes, SceneClass>;
