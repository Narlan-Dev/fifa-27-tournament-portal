import { API_ENDPOINTS } from './api-endpoints';
import { HttpClient } from './http-client';
import { normalizeRegistration, normalizeRegistrations, normalizeSignupSettings } from 'domain/registration';
import { normalizeTournament } from 'domain/tournament';

import { SignupSettings } from 'types/registration';
import { TournamentPatch } from 'types/tournament';

/** Replaced by the server clock when the database receives the write. */
export const SERVER_TIMESTAMP = { '.sv': 'timestamp' };

const client = {
  tournament: {
    get: async () => normalizeTournament(await HttpClient.get<unknown>(API_ENDPOINTS.TOURNAMENT)),
    /** Writes only the given paths; updatedAt is stamped by the server clock. */
    update: (patch: TournamentPatch) => HttpClient.patch(API_ENDPOINTS.TOURNAMENT, { ...patch, updatedAt: SERVER_TIMESTAMP })
  },
  signup: {
    get: async () => normalizeSignupSettings(await HttpClient.get<unknown>(API_ENDPOINTS.SIGNUP)),
    update: (settings: Partial<SignupSettings>) => HttpClient.patch(API_ENDPOINTS.SIGNUP, settings)
  },
  registrations: {
    list: async () => normalizeRegistrations(await HttpClient.get<unknown>(API_ENDPOINTS.REGISTRATIONS)),
    get: async (id: string) => normalizeRegistration(id, await HttpClient.get<unknown>(`${API_ENDPOINTS.REGISTRATIONS}/${id}`)),
    create: (id: string, { name, phone, receiptType }: { name: string; phone: string; receiptType: string }) =>
      HttpClient.put(`${API_ENDPOINTS.REGISTRATIONS}/${id}`, {
        name,
        ...(phone && { phone }),
        receiptType,
        status: 'pending',
        createdAt: SERVER_TIMESTAMP
      }),
    remove: (id: string) => HttpClient.delete(`${API_ENDPOINTS.REGISTRATIONS}/${id}`),
    /** Atomic update across registrations and tournament; paths are relative to the app root. */
    decide: (patch: TournamentPatch) => HttpClient.patch(API_ENDPOINTS.ROOT, patch)
  },
  admins: {
    isAdmin: async (uid: string) => (await HttpClient.get<boolean | null>(`${API_ENDPOINTS.ADMINS}/${uid}`)) === true
  }
};

export default client;
