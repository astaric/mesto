import { onNewOuting } from '../../../core/nav';

export type Catch = 'fish' | 'octopus';

/** The catch bought in the fish shop, carried around the town until the next Play or pick from the minigame list. */
export const outing: { fish: Catch } = { fish: 'fish' };

onNewOuting(() => { outing.fish = 'fish'; });
