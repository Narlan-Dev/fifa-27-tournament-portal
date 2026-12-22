import { FormEvent, useState } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';
import { toast } from 'sonner';

import { Icon } from 'assets/icons';
import { getAuthErrorMessageId, useChangePasswordMutation } from 'framework/rest/auth';
import useAuth from 'hooks/useAuth';

const MIN_PASSWORD_LENGTH = 6;

export default function PasswordForm() {
  const { formatMessage } = useIntl();
  const { logout } = useAuth();
  const changePassword = useChangePasswordMutation();
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const [currentPassword, newPassword, confirmation] = ['current', 'next', 'confirmation'].map((name) => String(data.get(name)));

    if (newPassword.length < MIN_PASSWORD_LENGTH)
      return setError(formatMessage({ id: 'password.tooShort' }, { count: MIN_PASSWORD_LENGTH }));
    if (newPassword !== confirmation) return setError(formatMessage({ id: 'password.mismatch' }));
    if (newPassword === currentPassword) return setError(formatMessage({ id: 'password.same' }));

    setError(null);
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          form.reset();
          toast(formatMessage({ id: 'password.changed' }));
        },
        onError: (cause) => {
          const messageId = getAuthErrorMessageId(cause);
          setError(formatMessage({ id: messageId === 'auth.error.invalidCredentials' ? 'password.wrongCurrent' : messageId }));
        }
      }
    );
  };

  return (
    <form className="drawer-form" onSubmit={submit}>
      <label>
        <FormattedMessage id="password.current" />
        <input type="password" name="current" autoComplete="current-password" required />
      </label>
      <div className="drawer-form-row">
        <label>
          <FormattedMessage id="password.new" />
          <input type="password" name="next" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </label>
        <label>
          <FormattedMessage id="password.confirm" />
          <input type="password" name="confirmation" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </label>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="drawer-form-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={changePassword.isPending}>
          <FormattedMessage id={changePassword.isPending ? 'password.submitting' : 'password.submit'} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void logout()}>
          <Icon name="logout" />
          <FormattedMessage id="auth.signOut" />
        </button>
      </div>
    </form>
  );
}
