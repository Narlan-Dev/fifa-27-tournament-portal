import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

const ROOT = 'fifa_tournament';
const NODE = `${ROOT}/tournament`;
const NOW = { '.sv': 'timestamp' };
const ADMIN_UID = 'admin-uid';

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-fifa-tournament',
    database: { rules: readFileSync('database.rules.json', 'utf8') }
  });
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.database();
    await db.ref(`${ROOT}/admins/${ADMIN_UID}`).set(true);
    await db.ref(NODE).set({ playerNames: ['Ana', 'Bia'], groups: { A: ['Ana', 'Bia'] }, updatedAt: 1700000000000 });
  });
});

const anonymous = () => env.unauthenticatedContext().database();
const asUser = () => env.authenticatedContext('user-uid').database();
const asAdmin = () => env.authenticatedContext(ADMIN_UID).database();
const update = (db, patch) => db.ref(NODE).update({ ...patch, updatedAt: NOW });

describe('read', () => {
  it('anyone reads the tournament', async () => {
    await assertSucceeds(anonymous().ref(NODE).get());
  });

  it('nobody reads the root or the organizer list', async () => {
    await assertFails(anonymous().ref('/').get());
    await assertFails(anonymous().ref(`${ROOT}/admins`).get());
    await assertFails(asUser().ref(`${ROOT}/admins/${ADMIN_UID}`).get());
  });

  it('an account reads only its own organizer flag', async () => {
    const snapshot = await assertSucceeds(asAdmin().ref(`${ROOT}/admins/${ADMIN_UID}`).get());
    assert.equal(snapshot.val(), true);
  });
});

describe('write', () => {
  it('visitors and ordinary accounts cannot write', async () => {
    await assertFails(update(anonymous(), { 'knockoutScores/q1': '1-0' }));
    await assertFails(update(asUser(), { 'knockoutScores/q1': '1-0' }));
    await assertFails(asUser().ref(`${ROOT}/admins/user-uid`).set(true));
  });

  it('the organizer saves single scores, including every separator', async () => {
    await assertSucceeds(update(asAdmin(), { 'groupScores/A/0': '3-1', 'knockoutScores/q1': '2×0', 'knockoutScores/final': '1–1' }));
    await assertSucceeds(update(asAdmin(), { 'knockoutScores/q1': null }));
  });

  it('the organizer redraws the groups', async () => {
    await assertSucceeds(
      update(asAdmin(), {
        playerNames: ['Ana', 'Bia', 'Caio'],
        groups: { A: ['Caio'], B: ['Ana'], C: ['Bia'], D: [] },
        groupScores: null,
        knockoutScores: null
      })
    );
  });

  it('the organizer saves a format, with more groups and a bigger bracket', async () => {
    const config = { groupCount: 8, advancing: 2, format: 'single', prizeShares: [70, 30] };
    await assertSucceeds(update(asAdmin(), { config, 'groups/H': ['Ana'], 'groupScores/H/0': '1-0' }));
    await assertSucceeds(update(asAdmin(), { 'knockoutScores/o8': '1-0', 'knockoutScores/l13': '1-0', 'knockoutScores/third': '1-0' }));
  });

  it('refuses a format or a match that does not exist', async () => {
    const config = { groupCount: 2, advancing: 2, format: 'double', prizeShares: [100] };
    for (const wrong of [{ groupCount: 9 }, { advancing: 0 }, { format: 'swiss' }, { prizeShares: [0] }, { extra: true }]) {
      await assertFails(update(asAdmin(), { config: { ...config, ...wrong } }));
    }
    await assertFails(update(asAdmin(), { config: { groupCount: 2 } }));
    await assertFails(update(asAdmin(), { 'groups/I': ['Ana'] }));
    await assertFails(update(asAdmin(), { 'knockoutScores/l14': '1-0' }));
    await assertFails(update(asUser(), { config }));
  });

  it('the organizer creates the tournament from nothing', async () => {
    await env.withSecurityRulesDisabled((context) => context.database().ref(NODE).remove());
    await assertSucceeds(update(asAdmin(), { playerNames: ['Ana', 'Bia'] }));
  });

  it('rejects invalid data', async () => {
    await assertFails(asAdmin().ref(NODE).update({ 'knockoutScores/q1': '1-0' }));
    await assertFails(asAdmin().ref(NODE).update({ 'knockoutScores/q1': '1-0', updatedAt: 1 }));
    await assertFails(update(asAdmin(), { 'knockoutScores/q9': '1-0' }));
    await assertFails(update(asAdmin(), { 'knockoutScores/q1': 'x'.repeat(13) }));
    await assertFails(update(asAdmin(), { 'groupScores/I/0': '1-0' }));
    await assertFails(update(asAdmin(), { 'playerNames/64': 'Zed' }));
    await assertFails(update(asAdmin(), { 'playerNames/0': 'n'.repeat(41) }));
    await assertFails(update(asAdmin(), { extra: true }));
    await assertFails(update(asAdmin(), { playerNames: null }));
  });
});
