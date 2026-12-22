import { useState } from 'react';

import { FormattedMessage } from 'react-intl';

import { registrationCode } from 'domain/registration';
import { useRegistrationsQuery, useSignupSettingsMutation, useSignupSettingsQuery } from 'framework/rest/signup';
import useRegistrationActions from 'hooks/useRegistrationActions';
import { formatDateTime } from 'utils/format';
import ReceiptDialog from './ReceiptDialog';

import { Registration } from 'types/registration';

const whatsAppUrl = (phone: string) => `https://wa.me/${phone.length > 11 ? phone : `55${phone}`}`;

function Item({ registration }: { registration: Registration }) {
  const { approve, reject, remove } = useRegistrationActions();
  const { id, name, phone, status, receiptType, createdAt } = registration;
  const [showReceipt, setShowReceipt] = useState(false);

  // Closes first, so a confirmation is never stacked on top of the receipt.
  const answer = (action: (target: Registration) => Promise<void>) => {
    setShowReceipt(false);
    void action(registration);
  };

  return (
    <li className={`registration registration--${status}`}>
      <div className="registration-info">
        <strong>{name}</strong>
        <span>
          {formatDateTime(createdAt)} · {registrationCode(id)}
          {phone && (
            <>
              {' · '}
              <a href={whatsAppUrl(phone)} target="_blank" rel="noopener noreferrer">
                {phone}
              </a>
            </>
          )}
        </span>
        {status !== 'pending' && (
          <span className="registration-status">
            <FormattedMessage id={`registrations.status.${status}`} />
          </span>
        )}
      </div>
      <div className="registration-actions">
        {receiptType ? (
          <button type="button" className="btn btn-print btn-sm" onClick={() => setShowReceipt(true)}>
            <FormattedMessage id="receipt.view" />
          </button>
        ) : (
          <span className="registration-noreceipt">
            <FormattedMessage id="receipt.none" />
          </span>
        )}
        {status !== 'approved' && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void approve(registration)}>
            <FormattedMessage id="registrations.approve" />
          </button>
        )}
        {status === 'pending' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void reject(registration)}>
            <FormattedMessage id="registrations.reject" />
          </button>
        ) : (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void remove(registration)}>
            <FormattedMessage id="registrations.remove" />
          </button>
        )}
      </div>
      {showReceipt && (
        <ReceiptDialog
          registration={registration}
          onClose={() => setShowReceipt(false)}
          onApprove={() => answer(approve)}
          onReject={() => answer(reject)}
        />
      )}
    </li>
  );
}

export default function RegistrationsPanel() {
  const settings = useSignupSettingsQuery();
  const saveSettings = useSignupSettingsMutation();
  const { data: registrations = [] } = useRegistrationsQuery(true);

  const pending = registrations.filter((item) => item.status === 'pending');
  const answered = registrations.filter((item) => item.status !== 'pending').reverse();
  const hasPix = Boolean(settings.data?.pix);
  // Shows the choice right away while the database confirms it.
  const open = saveSettings.isPending ? Boolean(saveSettings.variables?.open) : Boolean(settings.data?.open);

  return (
    <>
      <label className="switch">
        <input
          type="checkbox"
          role="switch"
          checked={open}
          disabled={!settings.data || (!hasPix && !open) || saveSettings.isPending}
          onChange={(event) => saveSettings.mutate({ open: event.target.checked })}
        />
        <span>
          <FormattedMessage id={open ? 'registrations.open' : 'registrations.closed'} />
        </span>
      </label>
      {settings.data && !hasPix && (
        <p className="drawer-hint">
          <FormattedMessage id="registrations.needsPix" />
        </p>
      )}
      {saveSettings.isError && (
        <p className="form-error" role="alert">
          <FormattedMessage id="error.save" />
        </p>
      )}

      {pending.length ? (
        <ul className="registration-list">
          {pending.map((item) => (
            <Item key={item.id} registration={item} />
          ))}
        </ul>
      ) : (
        <p className="drawer-hint">
          <FormattedMessage id="registrations.empty" />
        </p>
      )}

      {answered.length > 0 && (
        <details className="drawer-details">
          <summary>
            <FormattedMessage id="registrations.history" values={{ count: answered.length }} />
          </summary>
          <ul className="registration-list">
            {answered.map((item) => (
              <Item key={item.id} registration={item} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
