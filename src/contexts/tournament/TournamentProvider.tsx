import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useIntl } from 'react-intl';
import { toast } from 'sonner';

import { TournamentContext } from './TournamentContext';
import { resolveBracket } from 'domain/bracket';
import { computePrizes } from 'domain/prizes';
import { applyPatch, normalizeTournament } from 'domain/tournament';
import { createWriteQueue, WriteQueueState } from 'domain/write-queue';
import client from 'framework/rest/client';
import { ApiError } from 'framework/rest/client/http-client';
import { queryKeys } from 'framework/rest/query-keys';
import { useRealtimeTournament, useTournamentQuery } from 'framework/rest/tournament';
import useAuth from 'hooks/useAuth';

import { TournamentPatch, TournamentSnapshot } from 'types/tournament';

const EMPTY = normalizeTournament(null);

const isDenied = (error: unknown) => error instanceof ApiError && error.code === 'permission-denied';

export default function TournamentProvider({ children }: { children: ReactNode }) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const { isAdmin, logout } = useAuth();
  const query = useTournamentQuery();
  const liveStatus = useRealtimeTournament();
  const [edits, setEdits] = useState<WriteQueueState>({ pending: {}, status: 'saved' });

  const confirmLocally = useCallback(
    (patch: TournamentPatch) =>
      queryClient.setQueryData<TournamentSnapshot>(queryKeys.tournament, (current) => applyPatch(current ?? EMPTY, patch)),
    [queryClient]
  );

  const loseSession = useCallback(() => {
    toast.error(formatMessage({ id: 'auth.sessionLost' }));
    void logout();
  }, [formatMessage, logout]);

  // The rules require the player list, so the very first write of an empty database has to carry it.
  const persist = useCallback(
    (patch: TournamentPatch) => {
      const current = queryClient.getQueryData<TournamentSnapshot>(queryKeys.tournament) ?? EMPTY;
      return client.tournament.update(current.updatedAt ? patch : { playerNames: current.playerNames, ...patch });
    },
    [queryClient]
  );

  const [queue] = useState(() =>
    createWriteQueue({
      send: async (patch) => {
        await persist(patch);
        confirmLocally(patch);
      },
      onChange: setEdits,
      isFatal: isDenied,
      onFatal: loseSession
    })
  );

  // Never lose typed scores: flush when the tab is hidden and warn before closing with unsaved edits.
  const hasPending = Object.keys(edits.pending).length > 0;
  useEffect(() => {
    const flush = () => void queue.flush();
    const warn = (event: BeforeUnloadEvent) => {
      if (hasPending) event.preventDefault();
    };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('beforeunload', warn);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('beforeunload', warn);
    };
  }, [queue, hasPending]);

  const tournament = useMemo(() => applyPatch(query.data ?? EMPTY, edits.pending), [query.data, edits.pending]);
  const { bracket, matches, placings } = useMemo(() => resolveBracket(tournament), [tournament]);
  const prizes = useMemo(
    () => computePrizes(tournament.playerNames.length, tournament.config.prizeShares),
    [tournament.playerNames.length, tournament.config.prizeShares]
  );
  // Editing before the first load would overwrite stored data with the defaults.
  const canEdit = isAdmin && query.data !== undefined;

  const commit = useCallback(
    async (build: (current: TournamentSnapshot) => TournamentPatch | null, { discardEdits = false } = {}) => {
      if (!canEdit) return false;
      if (discardEdits) await queue.discard();
      const patch = build(queryClient.getQueryData<TournamentSnapshot>(queryKeys.tournament) ?? EMPTY);
      if (!patch) return false;
      // Sent before the optimistic update, so persist() still sees whether anything is stored.
      const request = persist(patch);
      confirmLocally(patch);
      try {
        await request;
        return true;
      } catch (error) {
        if (isDenied(error)) loseSession();
        else toast.error(formatMessage({ id: 'error.save' }));
        await queryClient.invalidateQueries({ queryKey: queryKeys.tournament });
        return false;
      }
    },
    [canEdit, queue, queryClient, persist, confirmLocally, loseSession, formatMessage]
  );

  const value = useMemo(
    () => ({
      tournament,
      bracket,
      matches,
      placings,
      prizes,
      canEdit,
      isError: query.isError && query.data === undefined,
      liveStatus,
      saveStatus: edits.status,
      retry: () => void query.refetch(),
      setGroupScore: (group: string, fixture: number, score: string) => {
        if (canEdit) queue.enqueue(`groupScores/${group}/${fixture}`, score);
      },
      setKnockoutScore: (match: string, score: string) => {
        if (canEdit) queue.enqueue(`knockoutScores/${match}`, score || null);
      },
      commit
    }),
    [tournament, bracket, matches, placings, prizes, canEdit, query, liveStatus, edits.status, queue, commit]
  );

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
}
