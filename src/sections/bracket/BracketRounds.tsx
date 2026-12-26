import { Fragment } from 'react';

import { FormattedMessage } from 'react-intl';

import { Round } from 'domain/bracket';
import MatchCard from './MatchCard';

/** Lines between two columns; every cell has the same height, so the ends meet the cards. */
function Connector({ from, to }: { from: number; to: number }) {
  const path = from === to * 2 ? 'M0 25 H18 V75 H0 M18 50 H36' : from === to ? 'M0 50 H36' : null;

  return (
    <div className="bracket-joints" aria-hidden="true">
      {path &&
        Array.from({ length: to }, (_, i) => (
          <svg key={i} className="bracket-connector" viewBox="0 0 36 100" preserveAspectRatio="none">
            <path d={path} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        ))}
    </div>
  );
}

export default function BracketRounds({ rounds }: { rounds: Round[] }) {
  return (
    <div className="bracket-rounds">
      {rounds.map((round, index) => {
        const highlighted = round.matches.length === 1 && index === rounds.length - 1;
        return (
          <Fragment key={round.matches[0].id}>
            {index > 0 && <Connector from={rounds[index - 1].matches.length} to={round.matches.length} />}
            <div className="bracket-round">
              <div className="bracket-label">
                <FormattedMessage id={round.title.id} values={{ number: round.title.number }} />{' '}
                <span>
                  <FormattedMessage id="bracket.games" values={{ count: round.matches.length }} />
                </span>
              </div>
              <div className="bracket-cells">
                {round.matches.map((match) => (
                  <div className="bracket-cell" key={match.id}>
                    <MatchCard
                      match={match}
                      className={highlighted ? `match--${match.id}` : ''}
                      icon={highlighted ? (match.side === 'lower' ? 'medal' : 'trophy-line') : undefined}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
