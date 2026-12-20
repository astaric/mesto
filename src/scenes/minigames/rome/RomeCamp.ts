import { W, BLEED } from '../../../core/layout';
import { DOOR_Y, EraCamp } from '../time/EraCamp';

/** The Roman camp beyond the time portal: the pottery, the smithy and the army. */
export class RomeCamp extends EraCamp {
  protected readonly era = 'rome';
  protected readonly doorX = { pottery: 400, forge: 1024, army: 1648 };
  protected readonly sky = 0xe8d29a;
  protected readonly houseScale = 0.62;

  constructor() { super('RomeCamp'); }

  protected drawPlace(): void {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0xbfe3ff).fillRect(-BLEED, -BLEED, W + 2 * BLEED, 320 + BLEED);
    g.fillStyle(0xd9bb78).fillRect(-BLEED, DOOR_Y, W + 2 * BLEED, 240);
    g.fillStyle(0xc9a865);
    for (let i = 0; i < 90; i++) g.fillEllipse((i * 397) % W, DOOR_Y + 30 + ((i * 131) % 200), 60, 24);
    for (const x of [90, 730, 1320, 1960]) this.add.image(x, DOOR_Y - 20, 'rome-cypress').setOrigin(0.5, 1).setDepth(DOOR_Y - 20).setScale(0.8);
  }
}
