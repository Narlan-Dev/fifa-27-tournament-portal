import { describe, expect, it } from 'vitest';

import { buildPixPayload, crc16, normalizePixKey } from 'domain/pix';
import {
  acceptsSignups,
  approvalPatch,
  nameError,
  newRegistrationId,
  normalizeRegistrations,
  normalizeSignupSettings,
  phoneError,
  revertPatch
} from 'domain/registration';

import { Registration } from 'types/registration';

describe('pix', () => {
  it('matches the checksum of the Banco Central example', () => {
    const example =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304';
    expect(crc16(example)).toBe('1D3D');
  });

  it('reproduces the Banco Central example when there is no amount', () => {
    const payload = buildPixPayload({
      key: '123e4567-e12b-12d1-a456-426655440000',
      receiver: 'Fulano de Tal',
      city: 'BRASILIA',
      amountCents: 0,
      txid: ''
    });
    expect(payload).toBe(
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D'
    );
  });

  it('carries the amount and the code, without accents', () => {
    const payload = buildPixPayload({ key: 'a@b.com', receiver: 'João Antônio', city: 'São Paulo', amountCents: 3500, txid: 'FIFA-12' });
    expect(payload).toContain('540535.00');
    expect(payload).toContain('5912Joao Antonio6009Sao Paulo');
    expect(payload).toContain('62100506FIFA12');
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  });

  it('accepts the key types banks use and normalizes them', () => {
    expect(normalizePixKey(' Pessoa@Exemplo.COM ')).toBe('pessoa@exemplo.com');
    expect(normalizePixKey('+55 (11) 91234-5678')).toBe('+5511912345678');
    expect(normalizePixKey('529.982.247-25')).toBe('52998224725');
    expect(normalizePixKey('11.222.333/0001-81')).toBe('11222333000181');
    expect(normalizePixKey('123E4567-E89B-12D3-A456-426614174000')).toBe('123e4567-e89b-12d3-a456-426614174000');
  });

  it('refuses what is ambiguous or wrong, such as a phone without +55', () => {
    expect(normalizePixKey('11912345678')).toBeNull();
    expect(normalizePixKey('111.111.111-11')).toBeNull();
    expect(normalizePixKey('minha chave')).toBeNull();
  });
});

const registration: Registration = { id: 'a'.repeat(32), name: 'Caio', phone: '', status: 'pending', receiptType: '', createdAt: 1 };

describe('registration', () => {
  it('validates the form fields', () => {
    expect(nameError('  A ')).not.toBeNull();
    expect(nameError('Jo')).toBeNull();
    expect(phoneError('')).toBeNull();
    expect(phoneError('(11) 91234-5678')).toBeNull();
    expect(phoneError('1234')).not.toBeNull();
  });

  it('creates unguessable ids in the format the rules require', () => {
    const ids = new Set(Array.from({ length: 50 }, newRegistrationId));
    expect(ids.size).toBe(50);
    expect([...ids].every((id) => /^[0-9a-f]{32}$/.test(id))).toBe(true);
  });

  it('lists the oldest first and ignores broken records', () => {
    const list = normalizeRegistrations({ b: { name: 'B', createdAt: 2 }, a: { name: 'A', createdAt: 1 }, c: { status: 'pending' } });
    expect(list.map((item) => item.name)).toEqual(['A', 'B']);
  });

  it('only accepts signups when open and with a PIX key', () => {
    const pix = { key: 'a@b.com', receiver: 'A', city: 'B' };
    expect(acceptsSignups(normalizeSignupSettings(null))).toBe(false);
    expect(acceptsSignups(normalizeSignupSettings({ open: true }))).toBe(false);
    expect(acceptsSignups(normalizeSignupSettings({ open: false, pix }))).toBe(false);
    expect(acceptsSignups(normalizeSignupSettings({ open: true, pix }))).toBe(true);
  });

  it('adds a new player on approval, and takes them out again on undo', () => {
    const approval = approvalPatch(['Ana', 'Bia'], registration, 'ts');
    expect(approval).toMatchObject({ added: true, roster: ['Ana', 'Bia', 'Caio'] });
    expect(approval?.patch['tournament/playerNames']).toEqual(['Ana', 'Bia', 'Caio']);
    expect(revertPatch(['Ana', 'Bia', 'Caio'], registration, true, 'ts').roster).toEqual(['Ana', 'Bia']);
  });

  it('does not duplicate someone already listed, nor remove them on undo', () => {
    const approval = approvalPatch(['caio', 'Bia'], registration, 'ts');
    expect(approval).toMatchObject({ added: false, roster: ['caio', 'Bia'] });
    expect(approval?.patch).not.toHaveProperty('tournament/playerNames');
    expect(revertPatch(['Caio', 'Bia'], registration, false, 'ts').patch).not.toHaveProperty('tournament/playerNames');
  });

  it('refuses to go over the player limit', () => {
    const full = Array.from({ length: 64 }, (_, i) => `P${i}`);
    expect(approvalPatch(full, registration, 'ts')).toBeNull();
  });
});
