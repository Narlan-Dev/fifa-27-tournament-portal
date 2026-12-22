import type { IncomingMessage, ServerResponse } from 'node:http';

import { DEFAULT_RECEIPT_MAX_SIZE_MB } from '../src/constants/receipts.ts';
import { MAX_NAME_LENGTH } from '../src/constants/tournament.ts';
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
  /** Attempts per address in 10 minutes. Family members may share one. */
  attemptsPerClient?: number;
  /** Accepted registrations per hour, from everyone together. */
  registrationsPerHour?: number;
  /** Uploads held in memory at the same time. */
  maxConcurrent?: number;
}

const KEY_PREFIX = 'fifa-tournament/receipts';
const RECEIPT_ROUTE = /^\/receipts\/([0-9a-f]{32})$/;
const REGISTRATION_ROUTE = /^\/registrations\/([0-9a-f]{32})$/;
const MEMORY_ROUTE = /^\/memory\/([0-9a-f]{32})$/;

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(code);
  }
}

// Name and phone travel as headers, never in the address: addresses end up in access logs.
function readApplicant(request: IncomingMessage) {
  let name: string;
  try {
    name = decodeURIComponent(String(request.headers['x-signup-name'] ?? ''));
  } catch {
    throw new HttpError(400, 'invalid-data');
  }
  name = name.replace(/\s+/g, ' ').trim();
  const phone = String(request.headers['x-signup-phone'] ?? '');
  if (name.length < 2 || name.length > MAX_NAME_LENGTH || !/^(\d{10,13})?$/.test(phone)) throw new HttpError(400, 'invalid-data');
  return { name, phone };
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
  attemptsPerClient = 10,
  registrationsPerHour = 60,
  maxConcurrent = 4
}: ApiDependencies) {
  const perClient = createRateLimiter(attemptsPerClient, 10 * 60_000);
  const accepted = createRateLimiter(registrationsPerHour, 60 * 60_000);
  const inProgress = new Set<string>();

  async function requireAdmin(request: IncomingMessage) {
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new HttpError(401, 'unauthenticated');
    if (!(await database.isAdmin(token))) throw new HttpError(403, 'forbidden');
  }

  function requireStorage() {
    if (!storage) throw new HttpError(503, 'storage-unavailable');
    return storage;
  }

  async function store(request: IncomingMessage, id: string, files: ReceiptStorage) {
    const applicant = readApplicant(request);
    if (!(await database.isSignupOpen())) throw new HttpError(403, 'signup-closed');
    // Once the registration is sent its receipt can no longer be replaced.
    if (await database.registrationExists(id)) throw new HttpError(409, 'already-registered');

    const body = await readBody(request, maxSizeMB * 1024 * 1024);
    const contentType = detectReceiptType(body);
    if (!contentType) throw new HttpError(415, 'unsupported-type');
    // Counted only now: refused requests must not use up everybody's quota.
    if (!accepted.allow('all')) throw new HttpError(429, 'rate-limited');

    const key = `${KEY_PREFIX}/${id}`;
    try {
      await files.upload(key, body, contentType);
      await database.createRegistration(id, { ...applicant, receiptType: contentType });
    } catch (error) {
      // The answer may have been lost after the record was written.
      if (await database.registrationExists(id)) return;
      // No file without a registration: nobody would ever see or delete it.
      await files.delete(key);
      accepted.release('all');
      throw error;
    }
  }

  async function register(request: IncomingMessage, id: string) {
    const files = requireStorage();
    if (!perClient.allow(clientOf(request))) throw new HttpError(429, 'rate-limited');
    if (inProgress.size >= maxConcurrent || inProgress.has(id)) throw new HttpError(503, 'busy');

    inProgress.add(id);
    try {
      await store(request, id, files);
    } finally {
      inProgress.delete(id);
    }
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

    const applicantId = REGISTRATION_ROUTE.exec(path)?.[1];
    if (applicantId) {
      if (request.method !== 'POST') throw new HttpError(405, 'method-not-allowed');
      await register(request, applicantId);
      return send(response, 201, {});
    }

    const id = RECEIPT_ROUTE.exec(path)?.[1];
    if (!id) throw new HttpError(404, 'not-found');

    switch (request.method) {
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
