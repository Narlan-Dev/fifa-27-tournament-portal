/** Entry point of the service that runs on the Ubuntu server, behind nginx. */
import { createServer } from 'node:http';

import { createApiFromEnv, missingR2Variables, missingServiceVariables } from './config.ts';

const { env } = process;

const missing = [...(env.RECEIPTS_STORAGE === 'memory' ? [] : missingR2Variables(env)), ...missingServiceVariables(env)];
if (missing.length) {
  console.error(`Variáveis não configuradas: ${missing.join(', ')}`);
  process.exit(1);
}
if (env.RECEIPTS_STORAGE === 'memory') console.warn('RECEIPTS_STORAGE=memory: os comprovantes somem ao reiniciar (só para testes).');

const server = createServer(createApiFromEnv(env));
server.requestTimeout = 60_000;
// Only nginx, on the same machine, talks to this process.
server.listen(Number(env.API_PORT) || 8787, '127.0.0.1', () => console.log('API de comprovantes no ar'));
