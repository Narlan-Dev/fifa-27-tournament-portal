import { useState } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';
import { toast } from 'sonner';

import { Icon } from 'assets/icons';
import QrCode from 'components/QrCode';
import { ENTRY_FEE_CENTS } from 'constants/prizes';
import { buildPixPayload, PixConfig } from 'domain/pix';
import { registrationCode } from 'domain/registration';
import { ReceiptError } from 'framework/rest/receipts';
import { useReceiptMaxSize } from 'framework/rest/signup';
import { formatMoney } from 'utils/format';
import { richText } from 'utils/rich-text';
import ReceiptField, { RECEIPT_INPUT_ID } from './ReceiptField';
import StepHeading from './StepHeading';

interface PaymentStepProps {
  id: string;
  name: string;
  pix: PixConfig;
  receipt: Blob | null;
  onReceipt: (receipt: Blob | null) => void;
  isSending: boolean;
  error: Error | null;
  onBack: () => void;
  onSend: (receipt: Blob) => void;
}

const SEND_ERRORS: Record<string, string> = {
  'too-large': 'signup.receipt.tooLarge',
  'unsupported-type': 'signup.receipt.type',
  'rate-limited': 'signup.error.rateLimited',
  'signup-closed': 'signup.closed.text',
  'storage-unavailable': 'signup.error.unavailable',
  busy: 'signup.error.busy'
};

export default function PaymentStep({ id, name, pix, receipt, onReceipt, isSending, error, onBack, onSend }: PaymentStepProps) {
  const { formatMessage } = useIntl();
  const [copied, setCopied] = useState(false);
  const [missing, setMissing] = useState(false);
  const maxSizeMB = useReceiptMaxSize();
  const code = registrationCode(id);
  const payload = buildPixPayload({ ...pix, amountCents: ENTRY_FEE_CENTS, txid: code });
  const amount = formatMoney(ENTRY_FEE_CENTS);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      toast(formatMessage({ id: 'signup.pix.copied' }));
    } catch {
      toast.error(formatMessage({ id: 'drawer.share.copyFailed' }));
    }
  };

  const send = () => {
    if (receipt) return onSend(receipt);
    setMissing(true);
    document.getElementById(RECEIPT_INPUT_ID)?.focus();
  };

  return (
    <div className="signup-form">
      <StepHeading>
        <FormattedMessage id="signup.payment.title" values={{ amount }} />
      </StepHeading>
      <p className="signup-lead">
        <FormattedMessage id="signup.payment.lead" values={{ ...richText, name }} />
      </p>

      <div className="pix-card">
        <QrCode value={payload} label={formatMessage({ id: 'signup.pix.qrLabel' }, { amount })} />
        <dl className="pix-summary">
          <dt>
            <FormattedMessage id="signup.pix.amount" />
          </dt>
          <dd className="pix-amount">{amount}</dd>
          {/* Shown so the payer can compare with what the bank app displays. */}
          <dt>
            <FormattedMessage id="signup.pix.receiver" />
          </dt>
          <dd>
            {pix.receiver} · {pix.city}
          </dd>
          <dt>
            <FormattedMessage id="signup.pix.code" />
          </dt>
          <dd>{code}</dd>
        </dl>
      </div>

      <div className="field">
        <label htmlFor="pix-payload">
          <FormattedMessage id="signup.pix.copyPaste" />
        </label>
        <div className="copy-row">
          <input id="pix-payload" readOnly value={payload} onFocus={(event) => event.target.select()} />
          <button type="button" className="share-copy" onClick={() => void copy()}>
            <Icon name={copied ? 'check' : 'copy'} />
            <FormattedMessage id={copied ? 'action.copied' : 'action.copy'} />
          </button>
        </div>
        <p className="field-help">
          <FormattedMessage id="signup.pix.copyHelp" />
        </p>
      </div>

      <ReceiptField
        receipt={receipt}
        isMissing={missing && !receipt}
        onChange={(file) => {
          setMissing(false);
          onReceipt(file);
        }}
      />

      {error && (
        <p className="form-error" role="alert">
          <FormattedMessage
            id={(error instanceof ReceiptError && SEND_ERRORS[error.code]) || 'signup.error.send'}
            values={{ size: maxSizeMB }}
          />
        </p>
      )}

      <div className="signup-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack} disabled={isSending}>
          <FormattedMessage id="signup.previous" />
        </button>
        <button type="button" className="btn btn-primary" onClick={send} disabled={isSending}>
          <FormattedMessage id={isSending ? 'signup.sending' : 'signup.paid'} />
        </button>
      </div>
    </div>
  );
}
