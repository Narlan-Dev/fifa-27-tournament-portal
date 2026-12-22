import { ReactNode, useState } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ApiError } from './http-client';

const shouldRetry = (failureCount: number, error: Error) =>
  !(error instanceof ApiError && ['permission-denied', 'not-found', 'config'].includes(error.code)) && failureCount < 1;

export default function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetry } } }));

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
