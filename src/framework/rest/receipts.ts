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

// Answers that may come from nginx, which does not send a code.
const STATUS_CODES: Record<number, string> = { 413: 'too-large', 429: 'rate-limited', 503: 'busy' };

async function call(url: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-store', ...init });
  } catch {
    throw new ReceiptError('unknown');
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ReceiptError(data?.error ?? STATUS_CODES[response.status] ?? 'unknown', response.status);
  }
  return response;
}

const asOrganizer = async (): Promise<HeadersInit> => ({ Authorization: `Bearer ${await getAuthToken()}` });

export const receiptsApi = {
  maxSizeMB: async () => ((await (await call(`${import.meta.env.BASE_URL}api/limits`, {})).json()) as { maxSizeMB: number }).maxSizeMB,
  /** The service stores the receipt and creates the registration in one step. */
  register: async (id: string, { name, phone }: { name: string; phone: string }, file: Blob) => {
    await call(`${import.meta.env.BASE_URL}api/registrations/${id}`, {
      method: 'POST',
      body: file,
      headers: { 'Content-Type': file.type, 'X-Signup-Name': encodeURIComponent(name), 'X-Signup-Phone': phone }
    });
  },
  link: async (id: string) => (await (await call(urlOf(id), { headers: await asOrganizer() })).json()) as ReceiptLink,
  remove: async (id: string) => {
    await call(urlOf(id), { method: 'DELETE', headers: await asOrganizer() });
  }
};
