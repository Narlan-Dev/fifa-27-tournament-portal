import { ReactNode } from 'react';

import { FormattedMessage } from 'react-intl';

import { Icon } from 'assets/icons';
import { ChampionTrophy } from 'assets/icons/illustrations';
import CountUp from 'components/CountUp';
import SectionHeader from 'components/SectionHeader';
import { PRIZE_SHARES } from 'constants/prizes';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';
import { richText } from 'utils/rich-text';

export default function PrizesSection() {
  const { prizes } = useTournament();

  const podium: [string, keyof typeof PRIZE_SHARES, ReactNode][] = [
    ['first', 'champion', <ChampionTrophy />],
    ['second', 'runnerUp', <Icon name="medal" className="podium-icon" />],
    ['third', 'third', <Icon name="medal" className="podium-icon" />],
    ['fourth', 'fourth', <Icon name="star" className="podium-icon" />]
  ];

  return (
    <section className="section" id="prizes">
      <SectionHeader
        number="03"
        eyebrow={<FormattedMessage id="prizes.eyebrow" />}
        title={<FormattedMessage id="prizes.title" />}
        description={
          <FormattedMessage id="prizes.description" values={{ ...richText, ...PRIZE_SHARES, total: formatMoney(prizes.total) }} />
        }
      />

      <div className="prize-panel">
        <div className="podium">
          {podium.map(([step, place, icon], index) => (
            <div className={`podium-step ${step}`} key={place}>
              <span className="podium-place" aria-hidden="true">
                {index + 1}
              </span>
              {icon}
              <div className="podium-value">
                <CountUp value={prizes[place]} format={formatMoney} />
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
