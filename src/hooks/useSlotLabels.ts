import { useCallback } from 'react';

import { useIntl } from 'react-intl';

import { MATCH_CODES } from 'constants/matches';
import { BRACKET, ResolvedMatch, Slot } from 'domain/bracket';

import { MatchId } from 'types/tournament';

/** Name shown on each side of a match: the player, or where the player will come from. */
export default function useSlotLabels() {
  const { formatMessage } = useIntl();

  return useCallback(
    (id: MatchId, match: ResolvedMatch): [string, string] => {
      const describe = (slot: Slot) => {
        if (slot.kind === 'group') return formatMessage({ id: 'slot.group' }, { position: slot.position + 1, group: slot.group });
        if (id === 'final') return formatMessage({ id: slot.match === 'uf' ? 'slot.upperChampion' : 'slot.lowerChampion' });
        return formatMessage({ id: `slot.${slot.kind}` }, { match: MATCH_CODES[slot.match] });
      };
      const [home, away] = BRACKET[id];
      return [match.home ?? describe(home), match.away ?? describe(away)];
    },
    [formatMessage]
  );
}
