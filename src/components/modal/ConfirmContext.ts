import { createContext } from 'react';

import type { ConfirmDialogProps } from './ConfirmDialog';

export type ConfirmOptions = Pick<ConfirmDialogProps, 'title' | 'message' | 'confirmText'>;

export const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);
