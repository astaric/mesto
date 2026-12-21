import type { en } from './en';

export const sl: Record<keyof typeof en, string> = {
  'group.rome': '🏛️ Stari Rim',
  'stage.pottery': 'Lončarnica',
  'stage.forge': 'Kovačnica',
  'stage.army': 'Vojska',
  'pottery.title': 'Oblikuj glino do črt',
  'forge.title': 'Skuj meče',
  'forge.heat': 'Tapni ogenj in segrej železo',
  'forge.hammer': 'Udarjaj po rezilu!',
  'battle.title': 'Pohodi ljudi prej kot druge vojske. Premagaj zelene!',
  'battle.score': 'Premagane vojske: {n} / {goal}',
  'battle.tooStrong': 'Imajo {n} vojakov. Najprej zberi več!',
  'battle.joined': '+{n} vojakov se ti je pridružilo!',
  'battle.won': 'Premagane so vse vojske!',
};
