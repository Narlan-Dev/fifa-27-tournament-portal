import { ReactNode } from 'react';

/** Rich-text tags shared by the messages that need inline emphasis. */
export const richText = {
  strong: (chunks: ReactNode) => <strong>{chunks}</strong>
};
