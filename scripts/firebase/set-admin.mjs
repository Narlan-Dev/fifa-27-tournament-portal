import { connect, fail, printBanner, readArgs, ROOT } from './lib.mjs';

const { values, positionals } = readArgs({ remove: { type: 'boolean', default: false } });
const [who] = positionals;
if (!who) fail('informe o e-mail ou o UID da conta. Ex.: node scripts/firebase/set-admin.mjs organizador@email.com --apply');

const connection = connect(values);
printBanner(connection, values.apply);

let user;
try {
  user = who.includes('@') ? await connection.auth.getUserByEmail(who) : await connection.auth.getUser(who);
} catch (error) {
  fail(`conta não encontrada no Firebase Auth (${who}): ${error.code ?? error.message}`);
}

const ref = connection.db.ref(`${ROOT}/admins/${user.uid}`);
const current = (await ref.get()).val() === true;
const wanted = !values.remove;

console.log(`Conta: ${user.email ?? '(sem e-mail)'} · uid ${user.uid}`);
console.log(`Administrador agora: ${current ? 'sim' : 'não'} → ${wanted ? 'sim' : 'não'}`);

if (current === wanted) {
  console.log('\nNada a fazer.');
} else if (values.apply) {
  if (wanted) await ref.set(true);
  else await ref.remove();
  console.log(`\n${wanted ? 'Acesso concedido.' : 'Acesso revogado.'}`);
} else {
  console.log('\nRode de novo com --apply para gravar.');
}

await connection.db.app.delete();
