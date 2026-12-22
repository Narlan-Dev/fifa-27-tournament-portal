import { ReactNode } from 'react';

import { useIntl } from 'react-intl';

import { Icon, IconName } from 'assets/icons';
import Confetti from 'components/Confetti';
import ScoreInput from 'components/ScoreInput';
import { MATCH_CODES } from 'constants/matches';
import useSlotLabels from 'hooks/useSlotLabels';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';

import { MatchId } from 'types/tournament';

interface MatchCardProps {
  id: MatchId;
  className: string;
  icon?: IconName;
  badge?: ReactNode;
}

export default function MatchCard({ id, className, icon, badge }: MatchCardProps) {
  const { formatMessage } = useIntl();
  const slotLabels = useSlotLabels();
  const { tournament, matches, canEdit, setKnockoutScore } = useTournament();
  const match = matches[id];
  const [home, away] = slotLabels(id, match);
  const title = formatMessage({ id: `match.${id}` });

  return (
    <div className={`match ${className}`}>
      <div className="match-head">
        <h4>
          {icon && <Icon name={icon} />}
          {title}
        </h4>
        <span className="match-badge">{badge ?? MATCH_CODES[id]}</span>
      </div>
      <div className="matchup">
        <span className="side">{home}</span>
        <span className="vs">×</span>
        <span className="side">{away}</span>
      </div>
      <div className="match-score">
        <ScoreInput
          value={tournament.knockoutScores[id]}
          readOnly={!canEdit}
          label={formatMessage({ id: 'score.label' }, { match: title })}
          onChange={(value) => setKnockoutScore(id, value)}
        />
      </div>
      <div className="match-result" aria-live="polite">
        {/* Keyed by the winner, so a new result pops in. */}
        <span key={match.winner ?? ''} className={match.winner ? 'result-new' : undefined}>
          <MatchResult id={id} />
        </span>
      </div>
      {id === 'final' && match.winner && <Confetti key={match.winner} />}
    </div>
  );
}

function MatchResult({ id }: { id: MatchId }) {
  const { formatMessage } = useIntl();
  const { matches, prizes } = useTournament();
  const { winner, isDraw } = matches[id];

  if (id === 'final') {
    const values = { name: winner ?? '', prize: formatMoney(prizes.champion) };
    if (isDraw) return formatMessage({ id: 'result.championDraw' });
    return formatMessage({ id: winner ? 'result.champion' : 'result.championPending' }, values);
  }

  if (isDraw) return formatMessage({ id: 'result.draw' });
  const toFinal = id === 'uf' || id === 'lf';
  if (winner) return formatMessage({ id: toFinal ? 'result.winnerToFinal' : 'result.winner' }, { name: winner });
  return formatMessage({ id: toFinal ? 'result.pendingToFinal' : 'result.pending' });
}
