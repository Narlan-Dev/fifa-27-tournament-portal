import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { connect, fail, printBanner, readArgs, ROOT } from './lib.mjs';

const { values } = readArgs({ restore: { type: 'string' } });
const connection = connect(values);
const ref = connection.db.ref(`${ROOT}/tournament`);
const EXTRAS = ['signup', 'registrations'];
const readExtras = async () =>
  Object.fromEntries(await Promise.all(EXTRAS.map(async (name) => [name, (await connection.db.ref(`${ROOT}/${name}`).get()).val()])));

if (!values.restore) {
  console.log(`Alvo: ${connection.target}`);
  const tournament = (await ref.get()).val();
  if (!tournament) {
    console.log('Ainda não há torneio gravado. Nada a salvar.');
  } else {
    const exportedAt = new Date().toISOString();
    const file = path.resolve('backups', `${ROOT}-${exportedAt.replace(/[:.]/g, '-')}.json`);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify({ exportedAt, target: connection.target, tournament, ...(await readExtras()) }, null, 2));
    console.log(`Salvo em ${path.relative(process.cwd(), file)}`);
  }
} else {
  const backup = JSON.parse(readFileSync(path.resolve(values.restore), 'utf8'));
  if (!backup?.tournament?.playerNames) fail('o arquivo não é um backup deste app; nada foi alterado');

  printBanner(connection, values.apply);
  console.log(`Backup de ${backup.exportedAt ?? 'data desconhecida'} (origem: ${backup.target ?? 'desconhecida'})`);

  // Older backups only hold the tournament: what they lack is left as it is.
  const saved = Object.fromEntries(['tournament', ...EXTRAS].filter((name) => backup[name] !== undefined).map((name) => [name, backup[name]]));
  const current = { tournament: (await ref.get()).val(), ...(await readExtras()) };

  if (Object.entries(saved).every(([name, value]) => isDeepStrictEqual(current[name], value))) {
    console.log('Nada a restaurar: o banco já está igual ao backup.');
  } else if (values.apply) {
    await connection.db.ref(ROOT).update(saved);
    console.log(`\nRestaurado: ${Object.keys(saved).join(', ')}.`);
  } else {
    console.log(`\nSeria substituído pelo arquivo: ${Object.keys(saved).join(', ')}. Rode de novo com --apply.`);
  }
}

await connection.db.app.delete();
