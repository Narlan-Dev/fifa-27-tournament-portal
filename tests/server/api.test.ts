import { createServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiDependencies, createApiHandler } from '../../server/app';
import { createApiFromEnv } from '../../server/config';
import { createDatabase, Database } from '../../server/database';
import { createServiceSignIn } from '../../server/service-account';
import { createRateLimiter } from '../../server/rate-limit';
import { detectReceiptType } from '../../server/receipts/file-type';
import { createMemoryStorage } from '../../server/storage/memory';
import { createR2Storage, LINK_TTL_SECONDS } from '../../server/storage/r2';

const ID = 'a'.repeat(32);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PDF = Buffer.from('%PDF-1.7 test');

const servers: Server[] = [];
afterEach(() => servers.splice(0).forEach((server) => server.close()));

async function listen(handler: (request: IncomingMessage, response: ServerResponse) => void) {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

function fakeDatabase(overrides: Partial<Database> = {}): Database {
  const created = new Set<string>();
  return {
    createRegistration: async (id) => void created.add(id),
    isSignupOpen: async () => true,
    registrationExists: async (id) => created.has(id),
    isAdmin: async (token) => token === 'organizer',
    ...overrides
  };
}

async function start(overrides: Partial<ApiDependencies> = {}) {
  const memory = createMemoryStorage('/memory');
  const url = await listen(createApiHandler({ database: fakeDatabase(), storage: memory, memory, ...overrides }));
  const register = (body: Buffer = JPEG, id = ID, headers: Record<string, string> = {}) =>
    fetch(`${url}/registrations/${id}`, {
      method: 'POST',
      body: new Uint8Array(body),
      headers: { 'X-Signup-Name': encodeURIComponent('João'), ...headers }
    });
  const asOrganizer = (method = 'GET', token = 'organizer') =>
    fetch(`${url}/receipts/${ID}`, { method, headers: { Authorization: `Bearer ${token}` } });
  return { url, memory, register, asOrganizer };
}

const codeOf = async (response: Response) => [response.status, ((await response.json()) as { error?: string }).error];
const idOf = (n: number) => n.toString(16).padStart(32, '0');

describe('registration', () => {
  it('stores the receipt and creates the record with what was detected', async () => {
    const createRegistration = vi.fn<Database['createRegistration']>().mockResolvedValue();
    const api = await start({ database: fakeDatabase({ createRegistration }) });
    expect((await api.register(PDF, ID, { 'X-Signup-Phone': '11912345678' })).status).toBe(201);
    expect(createRegistration).toHaveBeenCalledWith(ID, { name: 'João', phone: '11912345678', receiptType: 'application/pdf' });
  });

  it('refuses invalid names and phones', async () => {
    const api = await start();
    const invalid: Record<string, string>[] = [
      { 'X-Signup-Name': 'A' },
      { 'X-Signup-Name': 'n'.repeat(41) },
      { 'X-Signup-Name': '%' },
      { 'X-Signup-Phone': 'abc' }
    ];
    for (const headers of invalid) expect(await codeOf(await api.register(JPEG, ID, headers))).toEqual([400, 'invalid-data']);
  });

  it('refuses when signups are closed or the registration was already sent', async () => {
    const closed = await start({ database: fakeDatabase({ isSignupOpen: async () => false }) });
    expect(await codeOf(await closed.register())).toEqual([403, 'signup-closed']);
    const sent = await start({ database: fakeDatabase({ registrationExists: async () => true }) });
    expect(await codeOf(await sent.register())).toEqual([409, 'already-registered']);
  });

  it('refuses what is not an image or a PDF, whatever it claims to be', async () => {
    const api = await start();
    const response = await api.register(Buffer.from('<script>alert(1)</script>'), ID, { 'Content-Type': 'image/png' });
    expect(await codeOf(response)).toEqual([415, 'unsupported-type']);
  });

  it('refuses files over the configured limit', async () => {
    const api = await start({ maxSizeMB: 1 });
    expect((await api.register(Buffer.concat([JPEG, Buffer.alloc(1024 * 1024)]))).status).toBe(413);
  });

  it('takes the limit from ATTACHMENT_MAX_SIZE_MB, within a ceiling', async () => {
    const limitFor = async (ATTACHMENT_MAX_SIZE_MB?: string) => {
      const url = await listen(createApiFromEnv({ FIREBASE_DATABASE_URL: 'https://example.invalid', ATTACHMENT_MAX_SIZE_MB }));
      return ((await (await fetch(`${url}/limits`)).json()) as { maxSizeMB: number }).maxSizeMB;
    };
    expect(await Promise.all(['8', undefined, '', 'muito', '500'].map(limitFor))).toEqual([8, 10, 10, 10, 20]);
  });

  it('keeps no file when the record cannot be created, and does not count it', async () => {
    let fail = true;
    const createRegistration = async () => {
      if (fail) throw new Error('database down');
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const api = await start({ database: fakeDatabase({ createRegistration }), registrationsPerHour: 1 });
    expect((await api.register()).status).toBe(500);
    expect(await api.memory.getInlineLink(`fifa-tournament/receipts/${ID}`)).toBeNull();
    fail = false;
    expect((await api.register()).status).toBe(201);
    vi.restoreAllMocks();
  });

  it('limits attempts per address and accepted registrations in total', async () => {
    const api = await start({ attemptsPerClient: 2 });
    const statuses = [(await api.register(JPEG, idOf(1))).status, (await api.register(JPEG, idOf(2))).status];
    expect([...statuses, (await api.register(JPEG, idOf(3))).status]).toEqual([201, 201, 429]);

    const crowded = await start({ registrationsPerHour: 1 });
    await crowded.register(JPEG, idOf(1));
    expect((await crowded.register(JPEG, idOf(2))).status).toBe(429);
  });

  it('does not let refused requests use up the total quota', async () => {
    const api = await start({ registrationsPerHour: 1, attemptsPerClient: 100 });
    for (let i = 0; i < 20; i += 1) await api.register(Buffer.from('junk'), idOf(i));
    expect((await api.register()).status).toBe(201);
  });

  it('holds only a few uploads at once', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const isSignupOpen = async () => gate.then(() => true);
    const api = await start({ database: fakeDatabase({ isSignupOpen }), maxConcurrent: 1 });

    const first = api.register(JPEG, idOf(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(await codeOf(await api.register(JPEG, idOf(2)))).toEqual([503, 'busy']);
    release();
    expect((await first).status).toBe(201);
  });

  it('only accepts ids in the expected format', async () => {
    const api = await start();
    expect((await api.register(JPEG, '..%2Fsecret')).status).toBe(404);
    expect((await api.register(JPEG, 'short')).status).toBe(404);
  });

  it('says so while the storage is not configured', async () => {
    const api = await start({ storage: null, memory: undefined });
    expect(await codeOf(await api.register())).toEqual([503, 'storage-unavailable']);
  });
});

describe('organizer access', () => {
  it('only the organizer gets a link or deletes', async () => {
    const api = await start();
    await api.register();

    expect((await fetch(`${api.url}/receipts/${ID}`)).status).toBe(401);
    expect((await api.asOrganizer('GET', 'someone-else')).status).toBe(403);
    expect((await api.asOrganizer('DELETE', 'someone-else')).status).toBe(403);

    const link = (await (await api.asOrganizer()).json()) as { url: string; contentType: string };
    expect(link.contentType).toBe('image/jpeg');
    const file = await fetch(`${api.url}${link.url}`);
    expect(Buffer.from(await file.arrayBuffer())).toEqual(JPEG);

    expect((await api.asOrganizer('DELETE')).status).toBe(204);
    expect((await api.asOrganizer()).status).toBe(404);
  });
});

describe('service account', () => {
  const settings = { email: 'servico@exemplo.com', password: 'x', apiKey: 'key' };

  it('signs in once and reuses the token until it is about to expire', async () => {
    let time = 0;
    const request = vi.fn<typeof fetch>().mockImplementation(async () => new Response('{"idToken":"abc"}'));
    const getToken = createServiceSignIn(settings, request, () => time);
    expect([await getToken(), await getToken()]).toEqual(['abc', 'abc']);
    expect(request).toHaveBeenCalledTimes(1);
    time = 60 * 60_000;
    await getToken();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('writes the registration with that token', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
    const database = createDatabase('https://example.firebaseio.com', request, async () => 'service-token');
    await database.createRegistration(ID, { name: 'Ana', phone: '', receiptType: 'image/png' });
    const [url, init] = request.mock.calls[0];
    expect(String(url)).toContain(`/fifa_tournament/registrations/${ID}.json?auth=service-token`);
    expect(JSON.parse(String(init?.body))).toEqual({
      name: 'Ana',
      receiptType: 'image/png',
      status: 'pending',
      createdAt: { '.sv': 'timestamp' }
    });
  });
});

describe('database gateway', () => {
  const token = (payload: object) => `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`;

  it('asks the database, with the token, for that account’s own flag', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('true'));
    const database = createDatabase('https://example.firebaseio.com', request);
    expect(await database.isAdmin(token({ user_id: 'abc123' }))).toBe(true);
    const url = new URL(String(request.mock.calls[0][0]));
    expect(url.pathname).toBe('/fifa_tournament/admins/abc123.json');
    expect(url.searchParams.get('auth')).toContain('x.');
  });

  it('treats a refusal or a suspicious user id as not organizer', async () => {
    const refused = vi.fn<typeof fetch>().mockResolvedValue(new Response('{"error":"Permission denied"}', { status: 401 }));
    expect(await createDatabase('https://example.firebaseio.com', refused).isAdmin(token({ user_id: 'abc' }))).toBe(false);

    const request = vi.fn<typeof fetch>();
    const database = createDatabase('https://example.firebaseio.com', request);
    expect(await database.isAdmin(token({ user_id: '../tournament' }))).toBe(false);
    expect(await database.isAdmin('not-a-token')).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});

describe('R2 storage', () => {
  it('uploads through the S3 API and signs short-lived links', async () => {
    const calls: string[] = [];
    let exists = true;
    const endpoint = await listen((request, response) => {
      calls.push(`${request.method} ${request.url?.split('?')[0]} ${request.headers['content-type'] ?? ''}`.trim());
      request.resume();
      request.on('end', () => {
        if (request.method === 'HEAD' && !exists) return void response.writeHead(404).end();
        response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end();
      });
    });
    const storage = createR2Storage({ accountId: 'acc', accessKeyId: 'id', secretAccessKey: 'secret', bucket: 'receipts', endpoint });

    await storage.upload('fifa-tournament/receipts/abc', JPEG, 'image/jpeg');
    expect(calls[0]).toBe('PUT /receipts/fifa-tournament/receipts/abc image/jpeg');

    const link = await storage.getInlineLink('fifa-tournament/receipts/abc');
    const url = new URL(link!.url);
    expect(url.pathname).toBe('/receipts/fifa-tournament/receipts/abc');
    expect(url.searchParams.get('X-Amz-Expires')).toBe(String(LINK_TTL_SECONDS));
    expect(url.searchParams.get('X-Amz-Signature')).toBeTruthy();
    expect(link!.url).not.toContain('secret');

    exists = false;
    expect(await storage.getInlineLink('fifa-tournament/receipts/abc')).toBeNull();
  });
});

describe('helpers', () => {
  it('recognizes the accepted formats by content', () => {
    expect(detectReceiptType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(detectReceiptType(Buffer.from('RIFF0000WEBPVP8 '))).toBe('image/webp');
    expect(detectReceiptType(Buffer.from('GIF89a'))).toBeNull();
  });

  it('opens a new window after the previous one ends, and gives back released uses', () => {
    let time = 0;
    const limiter = createRateLimiter(1, 1000, () => time);
    expect([limiter.allow('a'), limiter.allow('a'), limiter.allow('b')]).toEqual([true, false, true]);
    limiter.release('a');
    expect(limiter.allow('a')).toBe(true);
    time = 1000;
    expect(limiter.allow('a')).toBe(true);
  });
});
