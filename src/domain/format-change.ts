import { drawGroups } from './draw';
import { hasDraw } from './tournament';

import { Tournament, TournamentConfig, TournamentPatch } from 'types/tournament';

/**
 * What saving a new format writes. A different number of groups means drawing again; a different
 * knockout empties its scores; new prize shares change nothing else.
 */
export function formatPatch(current: Tournament, config: TournamentConfig, random?: () => number): TournamentPatch {
  const previous = current.config;
  if (config.groupCount !== previous.groupCount && hasDraw(current)) {
    return { config, groups: drawGroups(current.playerNames, config.groupCount, random), groupScores: null, knockoutScores: null };
  }
  const sameKnockout =
    config.groupCount === previous.groupCount && config.advancing === previous.advancing && config.format === previous.format;
  return sameKnockout ? { config } : { config, knockoutScores: null };
}
