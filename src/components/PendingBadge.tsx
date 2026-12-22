import { useIntl } from 'react-intl';

import usePendingRegistrations from 'hooks/usePendingRegistrations';

export default function PendingBadge() {
  const { formatMessage } = useIntl();
  const count = usePendingRegistrations();

  if (!count) return null;

  return (
    <span className="pending-badge">
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{formatMessage({ id: 'registrations.pendingCount' }, { count })}</span>
    </span>
  );
}
