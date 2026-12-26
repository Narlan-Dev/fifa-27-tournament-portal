import { ReactNode } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';

import { Icon } from 'assets/icons';
import { ChampionTrophy } from 'assets/icons/illustrations';
import CountUp from 'components/CountUp';
import SectionHeader from 'components/SectionHeader';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';
import { richText } from 'utils/rich-text';

const STEPS: [string, string, ReactNode][] = [
  ['first', 'champion', <ChampionTrophy />],
  ['second', 'runnerUp', <Icon name="medal" className="podium-icon" />],
  ['third', 'third', <Icon name="medal" className="podium-icon" />],
  ['fourth', 'fourth', <Icon name="star" className="podium-icon" />]
];

export default function PrizesSection() {
  const { formatList, formatMessage } = useIntl();
  const { tournament, prizes } = useTournament();
  const steps = STEPS.slice(0, prizes.places.length);
  const split = formatList(
    steps.map(([, place], index) => formatMessage({ id: `prizes.share.${place}` }, { share: tournament.config.prizeShares[index] })),
    { type: 'conjunction' }
  ) as string;

  return (
    <section className="section" id="prizes">
      <SectionHeader
        number="03"
        eyebrow={<FormattedMessage id="prizes.eyebrow" />}
        title={<FormattedMessage id="prizes.title" />}
        description={<FormattedMessage id="prizes.description" values={{ ...richText, split, total: formatMoney(prizes.total) }} />}
      />

      <div className="prize-panel">
        <div className={`podium podium--${steps.length}`}>
          {steps.map(([step, place, icon], index) => (
            <div className={`podium-step ${step}`} key={place}>
              <span className="podium-place" aria-hidden="true">
                {index + 1}
              </span>
              {icon}
              <div className="podium-value">
                <CountUp value={prizes.places[index]} format={formatMoney} />
              </div>
              <div className="podium-label">
                <FormattedMessage id={`prizes.${place}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
