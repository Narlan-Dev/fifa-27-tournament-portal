import { FormEvent, useState } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';
import { toast } from 'sonner';

import { MAX_CITY_LENGTH, MAX_PIX_KEY_LENGTH, MAX_RECEIVER_LENGTH, normalizePixKey, toBrCodeText } from 'domain/pix';
import { useSignupSettingsMutation, useSignupSettingsQuery } from 'framework/rest/signup';

export default function PixSettingsForm() {
  const { formatMessage } = useIntl();
  const settings = useSignupSettingsQuery();
  const save = useSignupSettingsMutation();
  const [error, setError] = useState<string | null>(null);

  if (!settings.data) return null;
  const { pix } = settings.data;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const key = normalizePixKey(String(data.get('key')));
    const receiver = toBrCodeText(String(data.get('receiver')), MAX_RECEIVER_LENGTH);
    const city = toBrCodeText(String(data.get('city')), MAX_CITY_LENGTH);

    if (!key) return setError('pix.error.key');
    if (!receiver || !city) return setError('pix.error.required');

    setError(null);
    save.mutate(
      { pix: { key, receiver, city } },
      {
        onSuccess: () => toast(formatMessage({ id: 'pix.saved' })),
        onError: () => setError('error.save')
      }
    );
  };

  return (
    <details className="drawer-details" open={!pix}>
      <summary>
        <FormattedMessage id={pix ? 'pix.change' : 'pix.configure'} />
      </summary>
      {/* Remounts when the stored values change, so the fields always show what is saved. */}
      <form className="drawer-form" onSubmit={submit} key={JSON.stringify(pix)}>
        <p className="drawer-hint">
          <FormattedMessage id="pix.hint" />
        </p>
        <label>
          <FormattedMessage id="pix.key" />
          <input name="key" defaultValue={pix?.key} maxLength={MAX_PIX_KEY_LENGTH} autoComplete="off" required />
        </label>
        <div className="drawer-form-row">
          <label>
            <FormattedMessage id="pix.receiver" />
            <input name="receiver" defaultValue={pix?.receiver} maxLength={MAX_RECEIVER_LENGTH} autoComplete="off" required />
          </label>
          <label>
            <FormattedMessage id="pix.city" />
            <input name="city" defaultValue={pix?.city} maxLength={MAX_CITY_LENGTH} autoComplete="off" required />
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            <FormattedMessage id={error} />
          </p>
        )}
        <div className="drawer-form-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={save.isPending}>
            <FormattedMessage id="pix.save" />
          </button>
        </div>
      </form>
    </details>
  );
}
