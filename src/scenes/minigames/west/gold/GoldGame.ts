import { StageScene } from '../../../../core/MiniGame';

/** One of the ways to get gold: finished or left with ◀, it goes back to the mine to pick again. */
export abstract class GoldGame extends StageScene {
  protected fadeToNext(): void { this.fadeToScene('GoldMine'); }
}
