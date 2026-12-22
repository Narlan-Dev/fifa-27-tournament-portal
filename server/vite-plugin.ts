import type { Plugin } from 'vite';

import { createApiFromEnv } from './config.ts';

// Created in the emulator by scripts/firebase/sandbox-reset.mjs.
const SANDBOX_SERVICE = { email: 'servico@exemplo.com', password: 'senha-do-servico' };

/** Serves /api inside the dev server, so `yarn start` and `yarn sandbox` need no second process. */
export function receiptsApi(env: Record<string, string>): Plugin {
  return {
    name: 'receipts-api',
    apply: 'serve',
    configureServer(server) {
      if (!env.VITE_APP_FIREBASE_DATABASE_URL) return;
      const emulator = env.VITE_APP_FIREBASE_USE_EMULATOR === 'true';
      // In the sandbox the real keys of .env must not be used.
      const sandbox = {
        RECEIPTS_STORAGE: 'memory',
        SIGNUP_SERVICE_EMAIL: SANDBOX_SERVICE.email,
        SIGNUP_SERVICE_PASSWORD: SANDBOX_SERVICE.password,
        FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099'
      };
      server.middlewares.use(`${server.config.base}api`, createApiFromEnv({ ...env, ...(emulator && sandbox) }));
    }
  };
}
