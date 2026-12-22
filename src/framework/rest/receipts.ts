/** Client of the receipts API (server/), which keeps the files in Cloudflare R2. */
import { getAuthToken } from './client/http-client';

export class ReceiptError extends Error {
  constructor(
    /** Code sent by the API, or "unknown" when it could not be reached. */
    readonly code: string,
    readonly status?: number
  ) {
    super(code);
    this.name = 'ReceiptError';
  }
}

export interface ReceiptLink {
  url: string;
  contentType: string;
}

const urlOf = (id: string) => `${import.meta.env.BASE_URL}api/receipts/${id}`;

async function call(url: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-store', ...init });
  } catch {
    throw new ReceiptError('unknown');
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ReceiptError(data?.error ?? (response.status === 413 ? 'too-large' : 'unknown'), response.status);
  }
  return response;
}

const asOrganizer = async (): Promise<HeadersInit> => ({ Authorization: `Bearer ${await getAuthToken()}` });

export const receiptsApi = {
  maxSizeMB: async () => ((await (await call(`${import.meta.env.BASE_URL}api/limits`, {})).json()) as { maxSizeMB: number }).maxSizeMB,
  upload: async (id: string, file: Blob) => {
    const response = await call(urlOf(id), { method: 'POST', body: file, headers: { 'Content-Type': file.type } });
    return ((await response.json()) as { contentType: string }).contentType;
  },
  link: async (id: string) => (await (await call(urlOf(id), { headers: await asOrganizer() })).json()) as ReceiptLink,
  remove: async (id: string) => {
    await call(urlOf(id), { method: 'DELETE', headers: await asOrganizer() });
  }
};
