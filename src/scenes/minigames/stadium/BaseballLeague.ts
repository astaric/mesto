import { baseballSave, saveBaseball } from '../../../core/baseballSave';
import { League } from './League';

/** The baseball league: the same clubs and players on sale as in football, bought and beaten on their own. */
export class BaseballLeague extends League {
  constructor() {
    super('BaseballLeague', {
      match: 'Baseball', icon: '⚾', save: baseballSave, persist: saveBaseball,
      // sizes are squeezed here so that the biggest one stays above the name
      face: (scene, r) => scene.add.image(0, -115, 'baseball-fielder').setScale(0.21 + 0.12 * (r - 34) / 34),
    });
  }
}
