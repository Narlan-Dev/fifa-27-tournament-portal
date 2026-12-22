import { useQueryClient } from '@tanstack/react-query';
import { useIntl } from 'react-intl';
import { toast } from 'sonner';

import useConfirm from 'components/modal/useConfirm';
import { MAX_PLAYERS } from 'constants/tournament';
import { approvalPatch, revertPatch } from 'domain/registration';
import { applyPatch, isNameTaken } from 'domain/tournament';
import client, { SERVER_TIMESTAMP } from 'framework/rest/client';
import { ApiError } from 'framework/rest/client/http-client';
import { queryKeys } from 'framework/rest/query-keys';
import { receiptsApi } from 'framework/rest/receipts';
import useTournament from './useTournament';

import { Registration } from 'types/registration';
import { TournamentPatch, TournamentSnapshot } from 'types/tournament';

// Answers run one at a time: each approval builds the player list on top of the previous one.
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

/** Organizer answers to registrations, each one reversible. */
export default function useRegistrationActions() {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { tournament, canEdit } = useTournament();

  const message = (id: string, values?: Record<string, string | number>) => formatMessage({ id }, values);

  const roster = () => queryClient.getQueryData<TournamentSnapshot>(queryKeys.tournament)?.playerNames ?? tournament.playerNames;

  const send = async (request: () => Promise<void>, playerNames?: string[]) => {
    if (!canEdit) return false;
    try {
      await request();
    } catch (error) {
      const denied = error instanceof ApiError && error.code === 'permission-denied';
      toast.error(message(denied ? 'auth.sessionLost' : 'error.save'));
      return false;
    }
    if (playerNames)
      queryClient.setQueryData<TournamentSnapshot>(queryKeys.tournament, (current) => current && applyPatch(current, { playerNames }));
    await queryClient.invalidateQueries({ queryKey: queryKeys.registrations });
    return true;
  };

  const decide = (patch: TournamentPatch, playerNames?: string[]) => send(() => client.registrations.decide(patch), playerNames);

  const setStatus = ({ id }: Registration, status: 'pending' | 'rejected') => decide({ [`registrations/${id}/status`]: status });

  const approveNow = async (registration: Registration) => {
    const { name } = registration;
    if (
      isNameTaken(roster(), name) &&
      !(await confirm({
        title: message('confirm.approveListed.title'),
        message: message('confirm.approveListed.message', { name }),
        confirmText: message('confirm.approveListed.action')
      }))
    )
      return;

    const approval = approvalPatch(roster(), registration, SERVER_TIMESTAMP);
    if (!approval) return void toast.error(message('roster.maximum', { count: MAX_PLAYERS }));
    if (!(await decide(approval.patch, approval.roster))) return;

    toast(message(approval.added ? 'registrations.approvedAdded' : 'registrations.approvedListed', { name }), {
      action: {
        label: message('action.undo'),
        onClick: () =>
          void inOrder(() => {
            const revert = revertPatch(roster(), registration, approval.added, SERVER_TIMESTAMP);
            return decide(revert.patch, revert.roster);
          })
      }
    });
  };

  const approve = (registration: Registration) => inOrder(() => approveNow(registration));

  const reject = async (registration: Registration) => {
    if (!(await inOrder(() => setStatus(registration, 'rejected')))) return;
    toast(message('registrations.rejected', { name: registration.name }), {
      action: { label: message('action.undo'), onClick: () => void inOrder(() => setStatus(registration, 'pending')) }
    });
  };

  /** Erases the personal data of a registration that was already answered. */
  const remove = async (registration: Registration) => {
    const confirmed = await confirm({
      title: message('confirm.removeRegistration.title'),
      message: message('confirm.removeRegistration.message', { name: registration.name }),
      confirmText: message('confirm.removeRegistration.action')
    });
    if (!confirmed) return;
    await send(async () => {
      // The file first: if it fails the record stays, and removing can be tried again.
      if (registration.receiptType) await receiptsApi.remove(registration.id);
      await client.registrations.remove(registration.id);
    });
  };

  return { approve, reject, remove };
}
