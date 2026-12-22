import Dialog from '@mui/material/Dialog';
import { FormattedMessage, useIntl } from 'react-intl';

import { Icon } from 'assets/icons';
import { ENTRY_FEE_CENTS } from 'constants/prizes';
import { registrationCode } from 'domain/registration';
import { useReceiptQuery, useSignupSettingsQuery } from 'framework/rest/signup';
import { formatDateTime, formatMoney } from 'utils/format';

import { Registration } from 'types/registration';

interface ReceiptDialogProps {
  registration: Registration;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}

/** The receipt next to what it should say, so the organizer can compare and answer in one place. */
export default function ReceiptDialog({ registration, onClose, onApprove, onReject }: ReceiptDialogProps) {
  const { formatMessage } = useIntl();
  const { id, name, status, createdAt } = registration;
  const receipt = useReceiptQuery(id);
  const pix = useSignupSettingsQuery().data?.pix;
  const isPdf = receipt.data?.contentType === 'application/pdf';

  const expected = [
    ['signup.pix.amount', formatMoney(ENTRY_FEE_CENTS)],
    ['signup.pix.receiver', pix?.receiver ?? '—'],
    ['signup.pix.code', registrationCode(id)],
    ['receipt.sentAt', formatDateTime(createdAt)]
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth={false}
      aria-labelledby="receipt-title"
      slotProps={{ paper: { className: 'modal-card receipt-card' }, backdrop: { className: 'modal-backdrop' } }}
    >
      <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label={formatMessage({ id: 'action.close' })}>
        <Icon name="close" />
      </button>
      <h2 id="receipt-title">
        <FormattedMessage id="receipt.title" values={{ name }} />
      </h2>
      <p className="modal-desc">
        <FormattedMessage id="receipt.check" />
      </p>
      <dl className="receipt-expected">
        {expected.map(([label, value]) => (
          <div key={label}>
            <dt>
              <FormattedMessage id={label} />
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="receipt-file">
        {receipt.isPending && (
          <p role="status">
            <FormattedMessage id="signup.loading" />
          </p>
        )}
        {receipt.isError && (
          <p className="form-error" role="alert">
            <FormattedMessage id="receipt.error" />{' '}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void receipt.refetch()}>
              <FormattedMessage id="action.retry" />
            </button>
          </p>
        )}
        {receipt.data && !isPdf && <img src={receipt.data.url} alt={formatMessage({ id: 'receipt.title' }, { name })} />}
        {receipt.data && (
          <a className="btn btn-ghost btn-sm" href={receipt.data.url} target="_blank" rel="noopener noreferrer">
            <FormattedMessage id={isPdf ? 'receipt.openPdf' : 'receipt.open'} />
          </a>
        )}
      </div>

      <div className="drawer-form-actions">
        {status !== 'approved' && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onApprove}>
            <FormattedMessage id="registrations.approve" />
          </button>
        )}
        {status === 'pending' && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReject}>
            <FormattedMessage id="registrations.reject" />
          </button>
        )}
      </div>
    </Dialog>
  );
}
