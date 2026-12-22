import { API_ENDPOINTS } from './client/api-endpoints';

export const queryKeys = {
  tournament: [API_ENDPOINTS.TOURNAMENT] as const,
  signup: [API_ENDPOINTS.SIGNUP] as const,
  registrations: [API_ENDPOINTS.REGISTRATIONS] as const,
  registration: (id: string) => [API_ENDPOINTS.REGISTRATIONS, id] as const,
  receipt: (id: string) => ['receipt', id] as const,
  receiptMaxSize: ['receipt-max-size'] as const
};
