import { FormattedMessage, useIntl } from 'react-intl';
import { Link } from 'react-router';

import { Icon } from 'assets/icons';
import Audience from 'components/Audience';
import PendingBadge from 'components/PendingBadge';
import useAuth from 'hooks/useAuth';
import useSignupLink from 'hooks/useSignupLink';
import useTournament from 'hooks/useTournament';

export default function Topbar({ onAccount }: { onAccount: () => void }) {
  const { formatMessage } = useIntl();
  const { isAdmin } = useAuth();
  const { liveStatus } = useTournament();
  const online = liveStatus === 'open';
  const signup = useSignupLink();

  return (
    <div className="topline">
      <div className="brand">
        <svg className="brand-ball" aria-hidden="true">
          <use href="#i-ball" />
        </svg>
        <span className="brand-rule" aria-hidden="true" />
        <span className="brand-copy">
          <FormattedMessage id="brand.line1" />
          <br />
          <FormattedMessage id="brand.line2" />
        </span>
      </div>
      <nav className="topnav" aria-label={formatMessage({ id: 'nav.label' })}>
        <a href="#players">
          <Audience organizer="nav.players" visitor="nav.groups" />
        </a>
        <a href="#knockout">
          <FormattedMessage id="nav.bracket" />
        </a>
        <a href="#prizes">
          <FormattedMessage id="nav.prizes" />
        </a>
        {signup.visible && (
          <Link to="/inscricao">
            <FormattedMessage id="nav.signup" />
          </Link>
        )}
      </nav>
      <div className="topline-tools">
        <span className={`live-pill ${online ? 'is-online' : 'is-offline'}`} title={formatMessage({ id: 'live.title' })} role="status">
          <span className="live-dot" aria-hidden="true" />
          <FormattedMessage id={online ? 'live.online' : 'live.connecting'} />
        </span>
        <button type="button" className="auth-btn" onClick={onAccount}>
          <Icon name={isAdmin ? 'sliders' : 'lock'} />
          <FormattedMessage id={isAdmin ? 'auth.panel' : 'auth.signIn'} />
          <PendingBadge />
        </button>
      </div>
    </div>
  );
}
