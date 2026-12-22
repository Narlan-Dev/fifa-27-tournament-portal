import { ReactNode } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';

import { Icon, IconName } from 'assets/icons';
import CountUp from 'components/CountUp';
import { ENTRY_FEE_CENTS } from 'constants/prizes';
import { ADVANCING_PER_GROUP, GROUP_LETTERS } from 'constants/tournament';
import useTournament from 'hooks/useTournament';
import { formatMoney } from 'utils/format';

function Stat({ icon, value, label, hint }: { icon: IconName; value: ReactNode; label: string; hint?: string }) {
  return (
    <div className="stat">
      <Icon name={icon} className="stat-icon" />
      <div className="stat-text">
        <span className="stat-num">{value}</span>
        <span className="stat-label">
          <FormattedMessage id={label} />
        </span>
        {hint && (
          <span className="stat-sub">
            <FormattedMessage id={hint} />
          </span>
        )}
      </div>
    </div>
  );
}

export default function StatsBar() {
  const { formatMessage } = useIntl();
  const { tournament } = useTournament();

  return (
    <div className="stats" role="group" aria-label={formatMessage({ id: 'stats.label' })}>
      <Stat icon="users" value={<CountUp value={tournament.playerNames.length} />} label="stats.participants" />
      <Stat
        icon="ticket"
        value={<CountUp value={ENTRY_FEE_CENTS} format={(cents) => formatMoney(Math.round(cents / 100) * 100, 0)} />}
        label="stats.entryFee"
        hint="stats.perPlayer"
      />
      <Stat icon="grid" value={<CountUp value={GROUP_LETTERS.length} />} label="stats.groups" />
      <Stat icon="bracket" value={<CountUp value={GROUP_LETTERS.length * ADVANCING_PER_GROUP} />} label="stats.knockoutSpots" />
    </div>
  );
}
