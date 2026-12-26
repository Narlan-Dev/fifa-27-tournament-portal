import { FormattedMessage, useIntl } from 'react-intl';

import SectionHeader from 'components/SectionHeader';
import { Round } from 'domain/bracket';
import { qualifierCount } from 'domain/format';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';
import { richText } from 'utils/rich-text';
import BracketRounds from './BracketRounds';
import MatchCard from './MatchCard';

const countGames = (rounds: Round[]) => rounds.reduce((total, round) => total + round.matches.length, 0);

function Block({ side, rounds }: { side: 'upper' | 'lower' | 'single'; rounds: Round[] }) {
  return (
    <div className={`bracket-block bracket-block--${side}`}>
      <div className="bracket-block-head">
        <span className="bracket-block-tag">
          <FormattedMessage id={`bracket.${side}.tag`} />
        </span>
        <h3>
          <FormattedMessage id={`bracket.${side}.title`} />
        </h3>
        <span className="bracket-block-meta">
          <FormattedMessage id={`bracket.${side}.meta`} values={{ count: countGames(rounds) }} />
        </span>
      </div>
      <BracketRounds rounds={rounds} />
    </div>
  );
}

function ConsolationItem({ place, rank }: { place: 'third' | 'fourth'; rank: 3 | 4 }) {
  const { bracket, prizes, placings } = useTournament();
  const paid = prizes.places.length >= rank;
  const prize = paid ? formatMoney(prizes.places[rank - 1]) : '';
  const name = placings[place] ?? '—';

  return (
    <div className="consolation-item">
      <span className="consolation-place" aria-hidden="true">
        {rank}º
      </span>
      <p>
        <strong>
          <FormattedMessage id={paid ? `consolation.${place}.title` : `consolation.${place}.unpaid`} values={{ prize }} />
        </strong>
        <FormattedMessage id={`consolation.${place}.${bracket.format}`} />{' '}
        <span className="consolation-value">
          <FormattedMessage id={paid ? `consolation.${place}.value` : `consolation.${place}.name`} values={{ name, prize }} />
        </span>
      </p>
    </div>
  );
}

export default function BracketSection() {
  const { formatMessage } = useIntl();
  const { tournament, bracket, prizes } = useTournament();
  const championPrize = formatMoney(prizes.places[0]);
  const double = bracket.format === 'double';
  const legend: [string, string][] = [
    ['', 'upper'],
    ['legend-swatch--lower', 'lower'],
    ['legend-swatch--gf', 'final']
  ];

  return (
    <section className="section" id="knockout">
      <SectionHeader
        number="02"
        eyebrow={<FormattedMessage id="bracket.eyebrow" />}
        title={<FormattedMessage id="bracket.title" />}
        description={
          <FormattedMessage
            id={`bracket.description.${bracket.format}`}
            values={{ advancing: tournament.config.advancing, qualifiers: qualifierCount(tournament.config) }}
          />
        }
      />

      <div className="bracket-board">
        {double && (
          <div className="bracket-legend" role="group" aria-label={formatMessage({ id: 'bracket.legend.label' })}>
            {legend.map(([modifier, key]) => (
              <span className="legend-item" key={key}>
                <span className={`legend-swatch ${modifier}`} aria-hidden="true" />
                <FormattedMessage id={`bracket.legend.${key}`} values={richText} />
              </span>
            ))}
          </div>
        )}

        <Block side={double ? 'upper' : 'single'} rounds={bracket.upper} />
        {bracket.lower.length > 0 && <Block side="lower" rounds={bracket.lower} />}

        <div className="grand-final">
          <div className="grand-copy">
            <span className="grand-kicker">
              <FormattedMessage id="grandFinal.kicker" />
            </span>
            <h3>
              <FormattedMessage id={bracket.final.title.id} />
            </h3>
            <p>
              <FormattedMessage id={`grandFinal.description.${bracket.format}`} values={{ prize: championPrize }} />
            </p>
          </div>
          <MatchCard
            match={bracket.final}
            className="final-card grand-final-card"
            icon="trophy-line"
            badge={<FormattedMessage id="grandFinal.worth" values={{ prize: championPrize }} />}
          />
        </div>

        {bracket.third && (
          <div className="third-place">
            <MatchCard match={bracket.third} icon="medal" />
          </div>
        )}

        <div className="consolation-strip">
          <ConsolationItem place="third" rank={3} />
          <ConsolationItem place="fourth" rank={4} />
        </div>
      </div>
    </section>
  );
}
