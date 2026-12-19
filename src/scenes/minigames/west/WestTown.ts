import { W } from '../../../core/layout';
import { DOOR_Y, EraCamp } from '../time/EraCamp';

/** The Wild West town beyond the time portal: the gold mine, the oil field, the bandits' saloon, the bank and the jail. */
export class WestTown extends EraCamp {
  protected readonly era = 'west';
  protected readonly doorX = { gold: 210, oil: 615, bandits: 1024, bank: 1433, jail: 1838 };
  protected readonly sky = 0xf0c987;
  protected readonly houseScale = 0.4;

  constructor() { super('WestTown'); }

  protected drawPlace(): void {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0xffd9a0).fillRect(0, 0, W, 420);
    g.fillStyle(0xc9713f).fillTriangle(0, 640, 260, 300, 620, 640).fillTriangle(1300, 640, 1700, 340, 2100, 640);
    g.fillStyle(0xf0c987).fillRect(0, 620, W, 180);
    g.fillStyle(0xd9a860).fillRect(0, DOOR_Y, W, 240);
    g.fillStyle(0xc4924c);
    for (let i = 0; i < 90; i++) g.fillEllipse((i * 397) % W, DOOR_Y + 30 + ((i * 131) % 200), 60, 22);
    for (const [x, y, s] of [[520, 1140, 0.7], [960, 1420, 0.9], [1960, 1100, 0.7]]) this.add.image(x, y, 'west-cactus').setOrigin(0.5, 1).setDepth(y).setScale(s);
  }
}
