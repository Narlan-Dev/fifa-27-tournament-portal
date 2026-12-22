import { ReactNode } from 'react';

import Dialog from '@mui/material/Dialog';
import { FormattedMessage } from 'react-intl';

export interface ConfirmDialogProps {
  title: ReactNode;
  message: ReactNode;
  confirmText?: ReactNode;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ title, message, confirmText, open, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth={false}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      slotProps={{ paper: { className: 'modal-card' }, backdrop: { className: 'modal-backdrop' } }}
    >
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-message" className="modal-desc">
        {message}
      </p>
      <div className="drawer-form-actions">
        {/* The safe option receives focus, so a stray Enter does not erase anything. */}
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} autoFocus>
          <FormattedMessage id="action.cancel" />
        </button>
        <button type="button" className="btn btn-print btn-sm" onClick={onConfirm}>
          {confirmText ?? <FormattedMessage id="action.confirm" />}
        </button>
      </div>
    </Dialog>
  );
}
