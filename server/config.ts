import { DEFAULT_RECEIPT_MAX_SIZE_MB, RECEIPT_MAX_SIZE_MB_CEILING } from '../src/constants/receipts.ts';
import { createApiHandler } from './app.ts';
import { createDatabase } from './database.ts';
import { createMemoryStorage } from './storage/memory.ts';
import { createR2Storage } from './storage/r2.ts';

type Env = Record<string, string | undefined>;

const R2_VARIABLES = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME'] as const;

export const missingR2Variables = (env: Env) => R2_VARIABLES.filter((name) => !env[name]);

function maxSizeMB(value: string | undefined) {
  const megabytes = Number(value);
  return Number.isInteger(megabytes) && megabytes > 0 ? Math.min(megabytes, RECEIPT_MAX_SIZE_MB_CEILING) : DEFAULT_RECEIPT_MAX_SIZE_MB;
}

/** Builds the API from environment variables: R2 in production, memory for the sandbox. */
export function createApiFromEnv(env: Env) {
  const databaseURL = env.FIREBASE_DATABASE_URL || env.VITE_APP_FIREBASE_DATABASE_URL;
  if (!databaseURL) throw new Error('FIREBASE_DATABASE_URL não configurada');

  const memory = env.RECEIPTS_STORAGE === 'memory' ? createMemoryStorage() : undefined;
  const r2 = missingR2Variables(env).length
    ? null
    : createR2Storage({
        accountId: env.R2_ACCOUNT_ID!,
        accessKeyId: env.R2_ACCESS_KEY_ID!,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
        bucket: env.R2_BUCKET_NAME!,
        endpoint: env.R2_ENDPOINT
      });

  return createApiHandler({
    database: createDatabase(databaseURL),
    storage: memory ?? r2,
    memory,
    maxSizeMB: maxSizeMB(env.ATTACHMENT_MAX_SIZE_MB)
  });
}
