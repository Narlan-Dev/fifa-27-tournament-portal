import { useEffect } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { DEFAULT_RECEIPT_MAX_SIZE_MB } from 'constants/receipts';

import client from './client';
import { queryKeys } from './query-keys';
import { receiptsApi } from './receipts';

import { SignupSettings } from 'types/registration';

// Polling instead of streaming here: these screens tolerate a few seconds and it spares connections.
const STATUS_POLL_MS = 8000;
const LIST_POLL_MS = 10_000;

export const useSignupSettingsQuery = () => useQuery({ queryKey: queryKeys.signup, queryFn: client.signup.get });

/** One registration, followed until the organizer answers. */
export const useRegistrationQuery = (id: string) =>
  useQuery({
    queryKey: queryKeys.registration(id),
    queryFn: () => client.registrations.get(id),
    refetchInterval: (query) => (query.state.data === null || query.state.data?.status === 'approved' ? false : STATUS_POLL_MS)
  });

/** The whole list, for the organizer only; it is dropped from memory on logout. */
export function useRegistrationsQuery(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) queryClient.removeQueries({ queryKey: queryKeys.registrations, exact: true });
  }, [enabled, queryClient]);

  return useQuery({ queryKey: queryKeys.registrations, queryFn: client.registrations.list, enabled, refetchInterval: LIST_POLL_MS });
}

export interface CreateRegistrationInput {
  id: string;
  name: string;
  phone: string;
  receipt: Blob;
}

/** Sends the receipt first, so a registration never reaches the organizer without one. */
export const useCreateRegistrationMutation = () =>
  useMutation<void, Error, CreateRegistrationInput>({
    mutationFn: async ({ id, name, phone, receipt }) => {
      try {
        const receiptType = await receiptsApi.upload(id, receipt);
        await client.registrations.create(id, { name, phone, receiptType });
      } catch (error) {
        // A retry after a lost response is refused because the record exists: that is a success.
        if (await client.registrations.get(id).catch(() => null)) return;
        throw error;
      }
    }
  });

/** Upload limit in MB, as configured on the server; the default while it is unknown. */
export const useReceiptMaxSize = () =>
  useQuery({ queryKey: queryKeys.receiptMaxSize, queryFn: receiptsApi.maxSizeMB, staleTime: Infinity, retry: 1 }).data ??
  DEFAULT_RECEIPT_MAX_SIZE_MB;

/** Signed link to a receipt (organizer only). Renewed before it expires. */
export const useReceiptQuery = (id: string) =>
  useQuery({
    queryKey: queryKeys.receipt(id),
    queryFn: () => receiptsApi.link(id),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: 4 * 60_000
  });

export const useSignupSettingsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, Partial<SignupSettings>>({
    mutationFn: client.signup.update,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.signup })
  });
};
