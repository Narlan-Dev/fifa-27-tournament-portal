import { ReactNode } from 'react';

import { useIntl } from 'react-intl';

import { Icon, IconName } from 'assets/icons';
import Confetti from 'components/Confetti';
import ScoreInput from 'components/ScoreInput';
import { BracketMatch } from 'domain/bracket';
import useSlotLabels from 'hooks/useSlotLabels';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';

interface MatchCardProps {
  match: BracketMatch;
  className?: string;
  icon?: IconName;
  badge?: ReactNode;
}

export default function MatchCard({ match, className = '', icon, badge }: MatchCardProps) {
  const { formatMessage } = useIntl();
  const slotLabels = useSlotLabels();
  const { tournament, matches, canEdit, setKnockoutScore } = useTournament();
  const result = matches[match.id];
  const [home, away] = slotLabels(match, result);
  const title = formatMessage({ id: match.title.id }, { number: match.title.number });

  return (
    <div className={`match ${className}`}>
      <div className="match-head">
        <h4>
          {icon && <Icon name={icon} />}
          {title}
        </h4>
        <span className="match-badge">{badge ?? match.code}</span>
      </div>
      <div className="matchup">
        <span className="side">{home}</span>
        <span className="vs">×</span>
        <span className="side">{away}</span>
      </div>
      <div className="match-score">
        <ScoreInput
          value={tournament.knockoutScores[match.id] ?? ''}
          readOnly={!canEdit}
          label={formatMessage({ id: 'score.label' }, { match: title })}
          onChange={(value) => setKnockoutScore(match.id, value)}
        />
      </div>
      <div className="match-result" aria-live="polite">
        {/* Keyed by the winner, so a new result pops in. */}
        <span key={result.winner ?? ''} className={result.winner ? 'result-new' : undefined}>
          <MatchResult match={match} />
        </span>
      </div>
      {match.id === 'final' && result.winner && <Confetti key={result.winner} />}
    </div>
  );
}

function MatchResult({ match }: { match: BracketMatch }) {
  const { formatMessage } = useIntl();
  const { bracket, matches, prizes } = useTournament();
  const { winner, isDraw } = matches[match.id];

  if (match.id === 'final') {
    const values = { name: winner ?? '', prize: formatMoney(prizes.places[0]) };
    if (isDraw) return formatMessage({ id: 'result.championDraw' });
    return formatMessage({ id: winner ? 'result.champion' : 'result.championPending' }, values);
  }

  if (isDraw) return formatMessage({ id: 'result.draw' });
  const toFinal = bracket.final.slots.some((slot) => slot.kind === 'winner' && slot.match === match.id);
  const stage = !toFinal ? 'other' : bracket.format === 'double' ? 'grandFinal' : 'final';
  if (winner) return formatMessage({ id: toFinal ? 'result.winnerToFinal' : 'result.winner' }, { name: winner, stage });
  return formatMessage({ id: toFinal ? 'result.pendingToFinal' : 'result.pending' }, { stage });
}
