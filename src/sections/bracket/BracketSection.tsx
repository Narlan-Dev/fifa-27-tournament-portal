import { ReactNode } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';

import SectionHeader from 'components/SectionHeader';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';
import { richText } from 'utils/rich-text';
import MatchCard from './MatchCard';

const RoundLabel = ({ className, round, games }: { className: string; round: string; games: number }) => (
  <div className={`bracket-label ${className}`}>
    <FormattedMessage id={`round.${round}`} />{' '}
    <span>
      <FormattedMessage id="bracket.games" values={{ count: games }} />
    </span>
  </div>
);

const Connector = ({ className, path, width }: { className: string; path: string; width: number }) => (
  <svg className={`bracket-connector ${className}`} viewBox={`0 0 ${width} 100`} preserveAspectRatio="none" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
  </svg>
);

const UPPER_JOIN = 'M0 25 H18 V75 H0 M18 50 H36';

function Block({ side, children }: { side: 'upper' | 'lower'; children: ReactNode }) {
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
          <FormattedMessage id={`bracket.${side}.meta`} />
        </span>
      </div>
      <div className={`${side}-grid`}>{children}</div>
    </div>
  );
}

function ConsolationItem({ place, rank, loser }: { place: 'third' | 'fourth'; rank: number; loser: string | null }) {
  const { prizes } = useTournament();
  const prize = formatMoney(prizes[place]);

  return (
    <div className="consolation-item">
      <span className="consolation-place" aria-hidden="true">
        {rank}º
      </span>
      <p>
        <strong>
          <FormattedMessage id={`consolation.${place}.title`} values={{ prize }} />
        </strong>
        <FormattedMessage id={`consolation.${place}.description`} />{' '}
        <span className="consolation-value">
          <FormattedMessage id={`consolation.${place}.value`} values={{ name: loser ?? '—', prize }} />
        </span>
      </p>
    </div>
  );
}

export default function BracketSection() {
  const { formatMessage } = useIntl();
  const { matches, prizes } = useTournament();
  const championPrize = formatMoney(prizes.champion);

  return (
    <section className="section" id="knockout">
      <SectionHeader
        number="02"
        eyebrow={<FormattedMessage id="bracket.eyebrow" />}
        title={<FormattedMessage id="bracket.title" />}
        description={<FormattedMessage id="bracket.description" />}
      />

      <div className="bracket-board">
        <div className="bracket-legend" role="group" aria-label={formatMessage({ id: 'bracket.legend.label' })}>
          {(
            [
              ['', 'upper'],
              ['legend-swatch--lower', 'lower'],
              ['legend-swatch--gf', 'final']
            ] as const
          ).map(([modifier, key]) => (
            <span className="legend-item" key={key}>
              <span className={`legend-swatch ${modifier}`} aria-hidden="true" />
              <FormattedMessage id={`bracket.legend.${key}`} values={richText} />
            </span>
          ))}
        </div>

        <Block side="upper">
          <RoundLabel className="label-qf" round="quarterFinals" games={4} />
          <MatchCard id="q1" className="slot-q1" />
          <MatchCard id="q2" className="slot-q2" />
          <MatchCard id="q3" className="slot-q3" />
          <MatchCard id="q4" className="slot-q4" />
          <RoundLabel className="label-sf" round="semiFinals" games={2} />
          <MatchCard id="s1" className="slot-s1" />
          <MatchCard id="s2" className="slot-s2" />
          <RoundLabel className="label-uf" round="upperFinal" games={1} />
          <MatchCard id="uf" className="match--uf slot-uf" icon="trophy-line" />
          <Connector className="conn-qf1" width={36} path={UPPER_JOIN} />
          <Connector className="conn-qf2" width={36} path={UPPER_JOIN} />
          <Connector className="conn-uf" width={36} path={UPPER_JOIN} />
        </Block>

        <Block side="lower">
          <RoundLabel className="label-lr1" round="lowerRound1" games={2} />
          <MatchCard id="l1" className="slot-l1" />
          <MatchCard id="l2" className="slot-l2" />
          <RoundLabel className="label-lr2" round="lowerRound2" games={2} />
          <MatchCard id="l3" className="slot-l3" />
          <MatchCard id="l4" className="slot-l4" />
          <RoundLabel className="label-lsf" round="lowerSemiFinal" games={1} />
          <MatchCard id="l5" className="slot-l5" />
          <RoundLabel className="label-lf" round="lowerFinal" games={1} />
          <MatchCard id="lf" className="match--lf slot-lf" icon="medal" />
          <Connector className="conn-l1" width={30} path="M0 25 H30 M0 75 H30" />
          <Connector className="conn-l2" width={30} path="M0 25 H15 V75 H0 M15 50 H30" />
          <Connector className="conn-lf" width={30} path="M0 50 H30" />
        </Block>

        <div className="grand-final">
          <div className="grand-copy">
            <span className="grand-kicker">
              <FormattedMessage id="grandFinal.kicker" />
            </span>
            <h3>
              <FormattedMessage id="match.final" />
            </h3>
            <p>
              <FormattedMessage id="grandFinal.description" values={{ prize: championPrize }} />
            </p>
          </div>
          <MatchCard
            id="final"
            className="final-card grand-final-card slot-final"
            icon="trophy-line"
            badge={<FormattedMessage id="grandFinal.worth" values={{ prize: championPrize }} />}
          />
        </div>

        <div className="consolation-strip">
          <ConsolationItem place="third" rank={3} loser={matches.lf.loser} />
          <ConsolationItem place="fourth" rank={4} loser={matches.l5.loser} />
        </div>
      </div>
    </section>
  );
}
