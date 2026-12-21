// English source of truth for the text the games share; each game's own is in its folder's `en.ts`. Keys are English and
// namespaced by area (`stage.*`, `quest.*`, ...). `sl.ts` must define every key, which `tsc` enforces.
// Placeholders look like `{n}`. Emoji that carry meaning live inside the strings.
export const en = {
  // Shared
  'common.again': 'Again!',
  'common.bravo': 'Well done!',
  'common.yum': 'Yum!',

  // Title / menus
  'title.play': 'Play!',
  'title.minigames': 'Minigames',
  'select.title': 'Pick a game!',
  'map.go': "Let's go!",
  'ui.reload': 'Hold to reset the game (erases coins and stars)',
  'group.city': 'City',
  'stage.home': 'Home!',
  'stage.hunt': 'Hunt!',
  'city.hint': 'Tap a building to go there!',
  'shop.owned': 'Yours',
  'shop.equipped': '✔ In hand',
  'shop.earn': 'Collect coins in the forest, at the checkout and on the farm!',
} as const;
