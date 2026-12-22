import { FormEvent, useEffect } from 'react';

import Dialog from '@mui/material/Dialog';
import { FormattedMessage, useIntl } from 'react-intl';
import { toast } from 'sonner';

import { Icon } from 'assets/icons';
import { getAuthErrorMessageId, useLoginMutation } from 'framework/rest/auth';
import useAuth from 'hooks/useAuth';

interface LoginDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function LoginDialog({ open, onClose, onSuccess }: LoginDialogProps) {
  const { formatMessage } = useIntl();
  const { activate } = useAuth();
  const login = useLoginMutation();

  useEffect(() => {
    if (open) activate();
  }, [open, activate]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate(
      { email: String(form.get('email')).trim(), password: String(form.get('password')) },
      {
        onSuccess: () => {
          toast(formatMessage({ id: 'login.welcome' }));
          onSuccess();
        }
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      aria-labelledby="login-title"
      slotProps={{
        paper: { className: 'modal-card' },
        backdrop: { className: 'modal-backdrop' },
        transition: { onExited: () => login.reset() }
      }}
    >
      <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label={formatMessage({ id: 'action.close' })}>
        <Icon name="close" />
      </button>
      <div>
        <span className="modal-tag">
          <FormattedMessage id="login.tag" />
        </span>
      </div>
      <h2 id="login-title">
        <FormattedMessage id="login.title" />
      </h2>
      <p className="modal-desc">
        <FormattedMessage id="login.description" />
      </p>
      <form className="modal-form" onSubmit={submit}>
        <label>
          <FormattedMessage id="login.email" />
          <input type="email" name="email" autoComplete="username" required autoFocus />
        </label>
        <label>
          <FormattedMessage id="login.password" />
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
        {login.error && (
          <p className="form-error" role="alert">
            <FormattedMessage id={getAuthErrorMessageId(login.error)} />
          </p>
        )}
        <button type="submit" className="btn btn-primary modal-submit" disabled={login.isPending}>
          <FormattedMessage id={login.isPending ? 'login.submitting' : 'login.submit'} />
        </button>
      </form>
      <p className="modal-foot">
        <FormattedMessage id="login.foot" />
      </p>
    </Dialog>
  );
}
