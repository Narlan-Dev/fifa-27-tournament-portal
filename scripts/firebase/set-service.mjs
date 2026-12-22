// Creates (or renews the password of) the account the receipts service signs in with. Its credentials go
// to the local .env, never to the screen: copy those two lines to the server's .env.
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { connect, fail, printBanner, readArgs, ROOT } from './lib.mjs';

const DEFAULT_EMAIL = 'signup-service@fifa.arnexs.com';

const { values, positionals } = readArgs({ 'env-file': { type: 'string', default: '.env' } });
const envFile = values['env-file'];
const email = positionals[0] ?? DEFAULT_EMAIL;

const connection = connect(values);
printBanner(connection, values.apply);

const existing = await connection.auth.getUserByEmail(email).catch((error) => {
  if (error.code === 'auth/user-not-found') return null;
  return fail(`não foi possível consultar o Firebase Auth: ${error.code ?? error.message}`);
});
if (existing && (await connection.db.ref(`${ROOT}/admins/${existing.uid}`).get()).val() === true)
  fail(`${email} é uma conta de organizador: use outro e-mail para o serviço.`);

console.log(`Conta do serviço: ${email} (${existing ? 'já existe: a senha será trocada' : 'será criada'})`);

function saveToEnv(lines) {
  const current = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
  const kept = current.split('\n').filter((line) => !Object.keys(lines).some((name) => line.startsWith(`${name}=`)));
  const added = Object.entries(lines).map(([name, value]) => `${name}=${value}`);
  writeFileSync(envFile, `${kept.join('\n').trimEnd()}\n${added.join('\n')}\n`);
  chmodSync(envFile, 0o600);
}

if (values.apply) {
  const password = randomBytes(24).toString('base64url');
  const user = existing
    ? await connection.auth.updateUser(existing.uid, { password, disabled: false })
    : await connection.auth.createUser({ email, password, emailVerified: true });
  if (existing) await connection.auth.revokeRefreshTokens(user.uid);
  // Only one service account at a time.
  await connection.db.ref(`${ROOT}/services`).set({ [user.uid]: true });
  saveToEnv({ SIGNUP_SERVICE_EMAIL: email, SIGNUP_SERVICE_PASSWORD: password });
  console.log(`\nPronto. SIGNUP_SERVICE_EMAIL e SIGNUP_SERVICE_PASSWORD foram gravados em ${envFile}.`);
  console.log('Copie as duas linhas para o .env do servidor.');
} else {
  console.log('\nRode de novo com --apply para gravar.');
}

await connection.db.app.delete();
