import { useCallback } from 'react';

import { useIntl } from 'react-intl';

import { BracketMatch, ResolvedMatch, Slot } from 'domain/bracket';
import useTournament from './useTournament';

/** Name shown on each side of a match: the player, or where the player will come from. */
export default function useSlotLabels() {
  const { formatMessage } = useIntl();
  const { bracket } = useTournament();

  return useCallback(
    (match: BracketMatch, result: ResolvedMatch): [string, string] => {
      const describe = (slot: Slot) => {
        if (slot.kind === 'group') return formatMessage({ id: 'slot.group' }, { position: slot.position + 1, group: slot.group });
        if (slot.kind === 'seed') return formatMessage({ id: 'slot.seed' }, { position: slot.seed + 1 });
        if (match.id === 'final' && bracket.format === 'double')
          return formatMessage({ id: slot.match === 'uf' ? 'slot.upperChampion' : 'slot.lowerChampion' });
        const code = bracket.matches.find((other) => other.id === slot.match)?.code ?? slot.match;
        return formatMessage({ id: `slot.${slot.kind}` }, { match: code });
      };
      const [home, away] = match.slots;
      return [result.home ?? describe(home), result.away ?? describe(away)];
    },
    [formatMessage, bracket]
  );
}
