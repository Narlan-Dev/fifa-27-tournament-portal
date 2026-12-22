// The database is shared with other apps and a rules deploy replaces the whole file.
// This script reads the live rules and swaps only the fifa_tournament block.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { connect, printBanner, readArgs, ROOT } from './lib.mjs';

const { values } = readArgs();
const connection = connect(values);
printBanner(connection, values.apply);

const local = JSON.parse(readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8')).rules[ROOT];
const live = await connection.db.getRulesJSON();
const others = Object.keys(live.rules).filter((key) => key !== ROOT && !key.startsWith('.'));

console.log(`Blocos de outros apps, mantidos como estão: ${others.join(', ') || '(nenhum)'}`);
for (const key of ['.read', '.write']) {
  if (live.rules[key] !== undefined && live.rules[key] !== false && live.rules[key] !== 'false')
    console.log(`Atenção: a regra raiz "${key}" do banco é ${JSON.stringify(live.rules[key])} e vale também para este app.`);
}

if (isDeepStrictEqual(live.rules[ROOT], local)) {
  console.log(`\nO bloco ${ROOT} já está publicado. Nada a fazer.`);
} else if (values.apply) {
  const file = path.resolve('backups', `rules-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(live, null, 2));
  console.log(`\nRegras anteriores salvas em ${path.relative(process.cwd(), file)}`);

  await connection.db.setRules({ ...live, rules: { ...live.rules, [ROOT]: local } });
  console.log(`Bloco ${ROOT} publicado.`);
} else {
  console.log(`\nO bloco ${ROOT} seria ${live.rules[ROOT] ? 'atualizado' : 'adicionado'}. Rode de novo com --apply para publicar.`);
}

await connection.db.app.delete();
