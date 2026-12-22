import { useEffect, useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import client from './client';
import { API_ENDPOINTS } from './client/api-endpoints';
import { StreamStatus, subscribe } from './client/stream';
import { queryKeys } from './query-keys';
import { normalizeTournament } from 'domain/tournament';
import useActivity from 'hooks/useActivity';

const IDLE_MS = 10 * 60_000;
const FALLBACK_POLL_MS = 15_000;

export const useTournamentQuery = () => useQuery({ queryKey: queryKeys.tournament, queryFn: client.tournament.get });

/**
 * Pushes remote changes into the query cache. The connection is released while the tab is hidden or idle
 * (the free plan allows 100 simultaneous connections); polling covers a broken stream.
 */
export function useRealtimeTournament(): StreamStatus {
  const queryClient = useQueryClient();
  const active = useActivity(IDLE_MS);
  const [status, setStatus] = useState<StreamStatus>('connecting');

  useEffect(() => {
    if (!active) return;

    let pollTimer: ReturnType<typeof setInterval> | undefined;
    const stopPolling = () => {
      clearInterval(pollTimer);
      pollTimer = undefined;
    };

    const unsubscribe = subscribe(API_ENDPOINTS.TOURNAMENT, {
      onData: (data) => queryClient.setQueryData(queryKeys.tournament, normalizeTournament(data)),
      onStatus: (next) => {
        setStatus(next);
        if (next === 'open') stopPolling();
        else if (next === 'error' && !pollTimer)
          pollTimer = setInterval(() => void queryClient.invalidateQueries({ queryKey: queryKeys.tournament }), FALLBACK_POLL_MS);
      }
    });

    return () => {
      stopPolling();
      unsubscribe();
    };
  }, [active, queryClient]);

  return status;
}
