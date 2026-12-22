import { ServerValue } from 'firebase-admin/database';
import { connect, fail, ROOT } from './lib.mjs';

const SANDBOX_LOGIN = { email: 'organizador@exemplo.com', password: 'senha-12345' };

const reachable = await fetch('http://127.0.0.1:9000/', { signal: AbortSignal.timeout(3000) }).then(
  () => true,
  () => false
);
if (!reachable) fail('os emuladores não estão no ar. Use "yarn sandbox" (sobe tudo) ou rode "yarn emulators" antes.');

const { db, auth } = connect({ emulator: true });

await db.ref('/').remove();
const { users } = await auth.listUsers(1000);
if (users.length) await auth.deleteUsers(users.map((user) => user.uid));

const user = await auth.createUser({ ...SANDBOX_LOGIN, emailVerified: true });
await db.ref(`${ROOT}/admins/${user.uid}`).set(true);

// The account the receipts service uses to create registrations (see server/vite-plugin.ts).
const service = await auth.createUser({ email: 'servico@exemplo.com', password: 'senha-do-servico' });
await db.ref(`${ROOT}/services/${service.uid}`).set(true);

const groups = {
  A: ['Thales', 'João', 'Narlan'],
  B: ['Emanuel', 'Duda', 'Jean'],
  C: ['Ismael', 'Diego', 'Jhon Lucas'],
  D: ['Kauan', 'Samuel', 'Gabriel']
};
await db.ref(`${ROOT}/tournament`).set({
  playerNames: Object.values(groups).flat(),
  groups,
  groupScores: { A: ['3-1', '2x0', '1-1'], B: ['0-2', '4-1', '2-2'], C: ['5-0'] },
  updatedAt: ServerValue.TIMESTAMP
});

await db.ref(`${ROOT}/signup`).set({
  open: true,
  pix: { key: '123e4567-e89b-12d3-a456-426614174000', receiver: 'Organizador Exemplo', city: 'Sao Paulo' }
});
await db.ref(`${ROOT}/registrations/${'0'.repeat(31)}1`).set({ name: 'Pedro', status: 'pending', createdAt: ServerValue.TIMESTAMP });

console.log('\n┌─ SANDBOX pronto (emulador local: nada aqui chega ao banco real)');
console.log(`│  login: ${SANDBOX_LOGIN.email}  senha: ${SANDBOX_LOGIN.password}`);
console.log('└─ os dados somem ao encerrar (Ctrl+C) e voltam zerados na próxima vez\n');
await db.app.delete();
