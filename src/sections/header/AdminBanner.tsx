import { FormattedMessage } from 'react-intl';

import { Icon } from 'assets/icons';
import PendingBadge from 'components/PendingBadge';
import useAuth from 'hooks/useAuth';
import useTournament from 'hooks/useTournament';

export default function AdminBanner({ onOpenPanel }: { onOpenPanel: () => void }) {
  const { isAdmin, logout } = useAuth();
  const { saveStatus } = useTournament();

  if (!isAdmin) return null;

  return (
    <div className="admin-banner">
      <div className="admin-banner-info">
        <span className="admin-badge">
          <span className="admin-badge-dot" aria-hidden="true" />
          <FormattedMessage id="banner.badge" />
        </span>
        <span className="admin-banner-text">
          <FormattedMessage id="banner.text" />
        </span>
        <span className="save-state" data-state={saveStatus} role="status">
          <FormattedMessage id={`save.${saveStatus}`} />
        </span>
      </div>
      <div className="admin-banner-actions">
        <button type="button" className="admin-link" onClick={onOpenPanel}>
          <Icon name="sliders" />
          <FormattedMessage id="auth.panel" />
          <PendingBadge />
        </button>
        <button type="button" className="admin-link" onClick={() => void logout()}>
          <Icon name="logout" />
          <FormattedMessage id="auth.signOut" />
        </button>
      </div>
    </div>
  );
}
