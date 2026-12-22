import { FormattedMessage } from 'react-intl';

import { Icon, IconName } from 'assets/icons';
import Confetti from 'components/Confetti';
import { registrationCode } from 'domain/registration';
import { useRegistrationQuery } from 'framework/rest/signup';
import { richText } from 'utils/rich-text';

const ICONS: Record<string, IconName> = { pending: 'whistle', approved: 'check', rejected: 'close', missing: 'info' };

/** Follows one registration sent from this device. */
export default function StatusCard({ id, onForget }: { id: string; onForget: () => void }) {
  const { data: registration, isPending, isError } = useRegistrationQuery(id);

  if (isPending || (isError && !registration)) {
    return (
      <div className="status-card">
        <p role="status">
          <FormattedMessage id={isError ? 'signup.error.load' : 'signup.loading'} />
        </p>
      </div>
    );
  }

  const state = registration?.status ?? 'missing';

  return (
    <div className={`status-card status-card--${state}`}>
      {state === 'approved' && <Confetti />}
      <span className="status-icon" aria-hidden="true">
        <Icon name={ICONS[state]} />
      </span>
      <div role="status">
        <h3>
          <FormattedMessage id={`signup.status.${state}.title`} values={{ name: registration?.name ?? '' }} />
        </h3>
        <p>
          <FormattedMessage id={`signup.status.${state}.text`} values={{ ...richText, code: registrationCode(id) }} />
        </p>
      </div>
      {(state === 'rejected' || state === 'missing') && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onForget}>
          <FormattedMessage id="signup.status.dismiss" />
        </button>
      )}
    </div>
  );
}
