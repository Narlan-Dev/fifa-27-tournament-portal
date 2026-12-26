import { ReactNode } from 'react';

import Drawer from '@mui/material/Drawer';
import { FormattedMessage, useIntl } from 'react-intl';

import { Icon, IconName } from 'assets/icons';
import useAuth from 'hooks/useAuth';
import useTournament from 'hooks/useTournament';
import useTournamentActions from 'hooks/useTournamentActions';
import { formatDateTime } from 'utils/format';
import { richText } from 'utils/rich-text';
import FormatForm from './FormatForm';
import PasswordForm from './PasswordForm';
import PixSettingsForm from './PixSettingsForm';
import RegistrationsPanel from './RegistrationsPanel';
import ResultsPanel from './ResultsPanel';
import ShareLink from './ShareLink';

function DrawerSection({
  icon,
  title,
  className = '',
  children
}: {
  icon?: IconName;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`drawer-section ${className}`}>
      <h3>
        {icon && <Icon name={icon} />}
        <FormattedMessage id={title} />
      </h3>
      {children}
    </section>
  );
}

const Hint = ({ id, values }: { id: string; values?: Parameters<typeof FormattedMessage>[0]['values'] }) => (
  <p className="drawer-hint">
    <FormattedMessage id={id} values={values} />
  </p>
);

export default function OrganizerDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { formatMessage } = useIntl();
  const { email } = useAuth();
  const { tournament, liveStatus } = useTournament();
  const { draw, resetNames, clearScores } = useTournamentActions();
  const online = liveStatus === 'open';

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { className: 'admin-drawer', 'aria-labelledby': 'drawer-title', role: 'dialog' },
        backdrop: { className: 'overlay' }
      }}
    >
      <div className="drawer-head">
        <div>
          <p className="drawer-eyebrow">
            <FormattedMessage id="drawer.eyebrow" />
          </p>
          <h2 id="drawer-title">
            <FormattedMessage id="drawer.title" />
          </h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={formatMessage({ id: 'drawer.close' })}>
          <Icon name="close" />
        </button>
      </div>
      <div className="drawer-body">
        <div className="drawer-status" role="group" aria-label={formatMessage({ id: 'drawer.status' })}>
          <div className="status-item">
            <span className="status-label">
              <FormattedMessage id="drawer.connection" />
            </span>
            <span className="status-value">
              <span className={`live-dot ${online ? 'is-online' : ''}`} aria-hidden="true" />
              <FormattedMessage id={online ? 'live.online' : 'live.reconnecting'} />
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">
              <FormattedMessage id="drawer.lastChange" />
            </span>
            <span className="status-value">{formatDateTime(tournament.updatedAt)}</span>
          </div>
        </div>

        <DrawerSection icon="ticket" title="drawer.registrations.title">
          <Hint id="drawer.registrations.hint" />
          <RegistrationsPanel />
          <PixSettingsForm />
        </DrawerSection>

        <DrawerSection icon="bracket" title="drawer.format.title">
          <Hint id="drawer.format.hint" />
          <FormatForm />
        </DrawerSection>

        <DrawerSection icon="share" title="drawer.share.title">
          <Hint id="drawer.share.hint" />
          <ShareLink />
        </DrawerSection>

        <DrawerSection icon="pencil" title="drawer.results.title">
          <Hint id="drawer.results.hint" />
          <ResultsPanel />
        </DrawerSection>

        <DrawerSection icon="lock" title="drawer.account.title">
          <Hint id="drawer.account.hint" values={{ ...richText, email: email ?? '—' }} />
          <PasswordForm />
        </DrawerSection>

        <DrawerSection title="drawer.danger.title" className="drawer-danger">
          <Hint id="drawer.danger.hint" />
          <div className="drawer-danger-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void clearScores()}>
              <FormattedMessage id="drawer.danger.clear" />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void draw()}>
              <FormattedMessage id="drawer.danger.draw" />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void resetNames()}>
              <FormattedMessage id="drawer.danger.reset" />
            </button>
          </div>
        </DrawerSection>
      </div>
    </Drawer>
  );
}
