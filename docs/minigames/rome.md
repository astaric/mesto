# Ancient Rome (the time portal)

The city stage `portal` (a `kind: 'portal'` spot in the south row, west of the school) is a series into `journeys.rome`, whose hub is `RomeCamp`:
one screen with three houses walked into with the joystick, and a portal home (also ◀; both call `leaveSeries('portal')`).
All files are in `src/scenes/minigames/rome/`; `portal.ts` draws the portal both in the town and in the camp.

- **Pottery** (`Pottery.ts`, `potteryLogic.ts`): the pot is a stack of slices; drag a side until it meets the dash, where it snaps and stays.
  Three shapes (`POTS`), then fired. Cannot be played badly: 3 stars, paid by stars.
- **Smithy** (`Forge.ts`, `forgeLogic.ts`): tap the furnace to heat (`HEAT` blows), tap each piece of the blade `HITS` times. Three swords.
  A blow on cold iron is a miss (`starsFor`), paid by stars.
- **Army** (`Battlefield.ts`, `romeLogic.ts`, `romeSave.ts`): a big field. You start with 10 soldiers, and so does each of the twenty
  enemy armies. The armies march about; a person walked over joins whoever did it (+1), you or them (an army grows to `ARMY_MAX`
  at most). New people keep arriving out of sight, so a too strong army can always be caught up with. With at least as many soldiers
  you win and all of theirs join (`fight()`), otherwise you are sent back and lose nothing. Green number: beatable, red: not yet;
  the yellow arrow points to the nearest beatable one. Each army pays `ARMY_COINS`. The campaign (your soldiers, beaten armies, their
  sizes) is saved (`rome-save`); beating all twenty wins the stage and starts a new war. Pots and swords do not affect the army.
