import { useContext } from 'react';

import { ConfirmContext } from './ConfirmContext';

export default function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return confirm;
}
