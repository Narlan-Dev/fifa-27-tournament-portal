import type { Plugin } from 'vite';

import { createApiFromEnv } from './config.ts';

/** Serves /api inside the dev server, so `yarn start` and `yarn sandbox` need no second process. */
export function receiptsApi(env: Record<string, string>): Plugin {
  return {
    name: 'receipts-api',
    apply: 'serve',
    configureServer(server) {
      if (!env.VITE_APP_FIREBASE_DATABASE_URL) return;
      const emulator = env.VITE_APP_FIREBASE_USE_EMULATOR === 'true';
      server.middlewares.use(`${server.config.base}api`, createApiFromEnv({ ...env, ...(emulator && { RECEIPTS_STORAGE: 'memory' }) }));
    }
  };
}
