import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

const ROOT = 'fifa_tournament';
const NOW = { '.sv': 'timestamp' };
const ADMIN_UID = 'admin-uid';
const SERVICE_UID = 'service-uid';
const ID = 'a'.repeat(32);
const OTHER = 'b'.repeat(32);
const PIX = { key: 'pix@exemplo.com', receiver: 'Ana', city: 'Sao Paulo' };
const valid = { name: 'Caio', phone: '11912345678', status: 'pending', receiptType: 'image/jpeg', createdAt: NOW };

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
    await db.ref(`${ROOT}/services/${SERVICE_UID}`).set(true);
    await db.ref(`${ROOT}/signup`).set({ open: true, pix: PIX });
    await db.ref(`${ROOT}/registrations/${OTHER}`).set({ name: 'Bia', status: 'pending', createdAt: 1700000000000 });
    await db.ref(`${ROOT}/tournament`).set({ playerNames: ['Ana'], updatedAt: 1700000000000 });
  });
});

const anonymous = () => env.unauthenticatedContext().database();
const asUser = () => env.authenticatedContext('user-uid').database();
const asAdmin = () => env.authenticatedContext(ADMIN_UID).database();
const asService = () => env.authenticatedContext(SERVICE_UID).database();
const registration = (db, id = ID) => db.ref(`${ROOT}/registrations/${id}`);

describe('signup settings', () => {
  it('are public to read and only the organizer changes them', async () => {
    await assertSucceeds(anonymous().ref(`${ROOT}/signup`).get());
    await assertFails(anonymous().ref(`${ROOT}/signup/open`).set(false));
    await assertFails(asUser().ref(`${ROOT}/signup/pix`).set({ ...PIX, key: 'golpe@exemplo.com' }));
    await assertSucceeds(asAdmin().ref(`${ROOT}/signup`).update({ open: false }));
    await assertSucceeds(asAdmin().ref(`${ROOT}/signup`).update({ pix: PIX }));
  });

  it('reject malformed values', async () => {
    await assertFails(asAdmin().ref(`${ROOT}/signup/open`).set('yes'));
    await assertFails(asAdmin().ref(`${ROOT}/signup/pix`).set({ key: 'x' }));
    await assertFails(asAdmin().ref(`${ROOT}/signup/pix`).set({ ...PIX, receiver: 'n'.repeat(26) }));
    await assertFails(asAdmin().ref(`${ROOT}/signup/extra`).set(true));
  });
});

describe('registrations', () => {
  it('only the receipts service creates one; the visitor follows it by its id', async () => {
    await assertFails(registration(anonymous()).set(valid));
    await assertFails(registration(asUser()).set(valid));
    await assertSucceeds(registration(asService()).set(valid));
    const snapshot = await assertSucceeds(registration(anonymous()).get());
    assert.equal(snapshot.val().status, 'pending');
  });

  it('only the organizer lists them', async () => {
    await assertFails(anonymous().ref(`${ROOT}/registrations`).get());
    await assertFails(asUser().ref(`${ROOT}/registrations`).get());
    await assertSucceeds(asAdmin().ref(`${ROOT}/registrations`).get());
  });

  it('a visitor cannot approve, change or delete', async () => {
    await assertFails(registration(anonymous()).set({ ...valid, status: 'approved' }));
    await assertFails(registration(anonymous(), OTHER).set(valid));
    await assertFails(registration(anonymous(), OTHER).child('status').set('approved'));
    await assertFails(registration(anonymous(), OTHER).child('name').set('Outro'));
    await assertFails(registration(anonymous(), OTHER).remove());
    await assertFails(registration(asUser(), OTHER).child('status').set('approved'));
    await assertFails(anonymous().ref(`${ROOT}/registrations`).set({ [ID]: valid }));
  });

  it('the service can do nothing else', async () => {
    await assertFails(asService().ref(`${ROOT}/registrations`).get());
    await assertFails(registration(asService(), OTHER).child('status').set('approved'));
    await assertFails(registration(asService(), OTHER).set(valid));
    await assertFails(registration(asService(), OTHER).remove());
    await assertFails(registration(asService()).set({ ...valid, status: 'approved' }));
    await assertFails(asService().ref(`${ROOT}/signup/pix/key`).set('golpe@exemplo.com'));
    await assertFails(asService().ref(`${ROOT}/tournament/playerNames`).set(['X']));
    await assertFails(asService().ref(`${ROOT}/admins/${SERVICE_UID}`).set(true));
    await assertFails(asService().ref(`${ROOT}/services/other`).set(true));
  });

  it('nothing is accepted while signups are closed', async () => {
    await assertSucceeds(asAdmin().ref(`${ROOT}/signup/open`).set(false));
    await assertFails(registration(asService()).set(valid));
  });

  it('a registration needs a receipt of an accepted type', async () => {
    const withoutReceipt = { name: valid.name, status: valid.status, createdAt: NOW };
    await assertFails(registration(asService()).set(withoutReceipt));
    await assertFails(registration(asService()).set({ ...valid, receiptType: 'text/html' }));
  });

  it('rejects malformed data', async () => {
    await assertFails(registration(asService(), 'short').set(valid));
    await assertFails(registration(asService()).set({ ...valid, name: 'A' }));
    await assertFails(registration(asService()).set({ ...valid, name: 'n'.repeat(41) }));
    await assertFails(registration(asService()).set({ ...valid, phone: 'abc' }));
    await assertFails(registration(asService()).set({ ...valid, createdAt: 1 }));
    await assertFails(registration(asService()).set({ ...valid, paid: true }));
    await assertFails(registration(asService()).set({ ...valid, decidedAt: 1 }));
  });

  it('the organizer approves and adds the player in one write, and can undo it', async () => {
    const root = asAdmin().ref(ROOT);
    await assertSucceeds(
      root.update({
        [`registrations/${OTHER}/status`]: 'approved',
        [`registrations/${OTHER}/decidedAt`]: NOW,
        'tournament/playerNames': ['Ana', 'Bia'],
        'tournament/updatedAt': NOW
      })
    );
    await assertSucceeds(
      root.update({
        [`registrations/${OTHER}/status`]: 'pending',
        [`registrations/${OTHER}/decidedAt`]: null,
        'tournament/playerNames': ['Ana'],
        'tournament/updatedAt': NOW
      })
    );
    await assertSucceeds(root.update({ [`registrations/${OTHER}/status`]: 'rejected' }));
    await assertSucceeds(registration(asAdmin(), OTHER).remove());
  });

  it('an ordinary account cannot approve through the multi-location write', async () => {
    await assertFails(asUser().ref(ROOT).update({ [`registrations/${OTHER}/status`]: 'approved' }));
  });
});
