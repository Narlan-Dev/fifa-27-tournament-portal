import type { IncomingMessage, ServerResponse } from 'node:http';

import { DEFAULT_RECEIPT_MAX_SIZE_MB } from '../src/constants/receipts.ts';
import type { Database } from './database.ts';
import { createRateLimiter } from './rate-limit.ts';
import { detectReceiptType } from './receipts/file-type.ts';
import type { createMemoryStorage } from './storage/memory.ts';
import type { ReceiptStorage } from './storage/storage.ts';

export interface ApiDependencies {
  database: Database;
  /** Null while R2 is not configured. */
  storage: ReceiptStorage | null;
  memory?: ReturnType<typeof createMemoryStorage>;
  maxSizeMB?: number;
  uploadsPerClient?: number;
  uploadsInTotal?: number;
}

const KEY_PREFIX = 'fifa-tournament/receipts';
const RECEIPT_ROUTE = /^\/receipts\/([0-9a-f]{32})$/;
const MEMORY_ROUTE = /^\/memory\/([0-9a-f]{32})$/;

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(code);
  }
}

function send(response: ServerResponse, status: number, body?: unknown) {
  response.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}

async function readBody(request: IncomingMessage, maxBytes: number) {
  if (Number(request.headers['content-length'] ?? 0) > maxBytes) throw new HttpError(413, 'too-large');

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBytes) throw new HttpError(413, 'too-large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// nginx overwrites X-Real-IP with the address it sees (see deploy/nginx for Cloudflare's proxy).
const clientOf = (request: IncomingMessage) => String(request.headers['x-real-ip'] ?? request.socket.remoteAddress);

/** Request handler for /api (the prefix is already removed by nginx or by the dev server). */
export function createApiHandler({
  database,
  storage,
  memory,
  maxSizeMB = DEFAULT_RECEIPT_MAX_SIZE_MB,
  uploadsPerClient = 20,
  uploadsInTotal = 200
}: ApiDependencies) {
  const allowClient = createRateLimiter(uploadsPerClient, 10 * 60_000);
  const allowTotal = createRateLimiter(uploadsInTotal, 60 * 60_000);

  async function requireAdmin(request: IncomingMessage) {
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new HttpError(401, 'unauthenticated');
    if (!(await database.isAdmin(token))) throw new HttpError(403, 'forbidden');
  }

  function requireStorage() {
    if (!storage) throw new HttpError(503, 'storage-unavailable');
    return storage;
  }

  async function upload(request: IncomingMessage, id: string) {
    const files = requireStorage();
    if (!allowClient(clientOf(request)) || !allowTotal('all')) throw new HttpError(429, 'rate-limited');
    if (!(await database.isSignupOpen())) throw new HttpError(403, 'signup-closed');
    // Once the registration is sent its receipt can no longer be replaced.
    if (await database.registrationExists(id)) throw new HttpError(409, 'already-registered');

    const body = await readBody(request, maxSizeMB * 1024 * 1024);
    const contentType = detectReceiptType(body);
    if (!contentType) throw new HttpError(415, 'unsupported-type');

    await files.upload(`${KEY_PREFIX}/${id}`, body, contentType);
    return contentType;
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const path = (request.url ?? '/').split('?')[0];
    if (request.method === 'GET' && path === '/health') return send(response, 200, { ok: true });
    // The signup form asks, so the limit is configured in one place only.
    if (request.method === 'GET' && path === '/limits') return send(response, 200, { maxSizeMB });

    const file = request.method === 'GET' && memory?.read(MEMORY_ROUTE.exec(path)?.[1] ?? '');
    if (file) {
      response.writeHead(200, { 'Content-Type': file.contentType, 'X-Content-Type-Options': 'nosniff' });
      return void response.end(file.body);
    }

    const id = RECEIPT_ROUTE.exec(path)?.[1];
    if (!id) throw new HttpError(404, 'not-found');

    switch (request.method) {
      case 'POST':
        return send(response, 201, { contentType: await upload(request, id) });
      case 'GET': {
        await requireAdmin(request);
        const link = await requireStorage().getInlineLink(`${KEY_PREFIX}/${id}`);
        if (!link) throw new HttpError(404, 'not-found');
        return send(response, 200, link);
      }
      case 'DELETE':
        await requireAdmin(request);
        await requireStorage().delete(`${KEY_PREFIX}/${id}`);
        return send(response, 204);
      default:
        throw new HttpError(405, 'method-not-allowed');
    }
  }

  return (request: IncomingMessage, response: ServerResponse) => {
    void handle(request, response).catch((error: unknown) => {
      if (!(error instanceof HttpError)) console.error(error);
      const { status, code } = error instanceof HttpError ? error : { status: 500, code: 'internal' };
      if (!response.headersSent) send(response, status, { error: code });
      // Stops reading a body that was refused.
      if (status === 413) request.destroy();
    });
  };
}
