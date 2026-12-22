import { ChangeEvent, useCallback, useState } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';

import { RECEIPT_TYPES } from 'constants/receipts';
import { useReceiptMaxSize } from 'framework/rest/signup';
import { prepareReceipt } from 'utils/receipt-image';

export const RECEIPT_INPUT_ID = 'signup-receipt';

interface ReceiptFieldProps {
  receipt: Blob | null;
  isMissing: boolean;
  onChange: (receipt: Blob | null) => void;
}

export default function ReceiptField({ receipt, isMissing, onChange }: ReceiptFieldProps) {
  const { formatMessage } = useIntl();
  const maxSizeMB = useReceiptMaxSize();
  const [rejected, setRejected] = useState<string | null>(null);
  // The temporary address lives as long as the image on screen.
  const showPreview = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image || !receipt) return;
      const url = URL.createObjectURL(receipt);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [receipt]
  );

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const prepared = await prepareReceipt(file);
    let problem: string | null = null;
    if (!(RECEIPT_TYPES as readonly string[]).includes(prepared.type)) problem = 'signup.receipt.type';
    else if (prepared.size > maxSizeMB * 1024 * 1024) problem = 'signup.receipt.tooLarge';
    setRejected(problem);
    onChange(problem ? null : prepared);
  };

  const error = rejected ?? (isMissing ? 'signup.receipt.required' : null);

  return (
    <div className="field">
      <label htmlFor={RECEIPT_INPUT_ID}>
        <FormattedMessage id="signup.receipt.label" />
      </label>
      {/* The native control is invisible on top of the button: its own "no file chosen" text is wrong once the step is reopened. */}
      <div className="receipt-picker">
        <input
          id={RECEIPT_INPUT_ID}
          type="file"
          accept={RECEIPT_TYPES.join(',')}
          aria-invalid={error !== null || undefined}
          aria-describedby="signup-receipt-help"
          onChange={(event) => void pick(event)}
        />
        <span className="btn btn-ghost" aria-hidden="true">
          <FormattedMessage id={receipt ? 'signup.receipt.change' : 'signup.receipt.pick'} />
        </span>
      </div>
      <p id="signup-receipt-help" className={error ? 'field-error' : 'field-help'} aria-live="polite">
        <FormattedMessage id={error ?? (receipt ? 'signup.receipt.ready' : 'signup.receipt.help')} values={{ size: maxSizeMB }} />
      </p>
      {receipt?.type.startsWith('image/') && (
        <img ref={showPreview} className="receipt-preview" alt={formatMessage({ id: 'signup.receipt.previewAlt' })} />
      )}
    </div>
  );
}
