import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ServerValue } from 'firebase-admin/database';
import { fromLegacyDatabase } from './legacy.mjs';
import { connect, fail, printBanner, readArgs, ROOT } from './lib.mjs';

const { values, positionals } = readArgs({ force: { type: 'boolean', default: false } });
const file = path.resolve(positionals[0] ?? 'data/db.json');

let tournament;
try {
  tournament = fromLegacyDatabase(JSON.parse(readFileSync(file, 'utf8')));
} catch (error) {
  fail(`não foi possível ler ${file}: ${error.message}`);
}

const connection = connect(values);
printBanner(connection, values.apply);
console.log(`Jogadores (${tournament.playerNames.length}): ${tournament.playerNames.join(', ')}`);
for (const [letter, players] of Object.entries(tournament.groups)) console.log(`Grupo ${letter}: ${players.join(', ')}`);

const ref = connection.db.ref(`${ROOT}/tournament`);
const exists = (await ref.get()).exists();

if (exists && !values.force) {
  console.log('\nJá existe um torneio gravado; use --force para substituí-lo (faça "yarn firebase:backup" antes).');
} else if (values.apply) {
  await ref.set({ ...tournament, updatedAt: ServerValue.TIMESTAMP });
  console.log('\nTorneio importado.');
} else {
  console.log('\nRode de novo com --apply para gravar.');
}

await connection.db.app.delete();
