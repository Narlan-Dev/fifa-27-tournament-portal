/**
 * Static PIX "BR Code" (Banco Central do Brasil, Manual do BR Code / EMV MPM). The bank app reads key,
 * amount and receiver from the text itself, so no payment gateway is involved.
 */

export interface PixConfig {
  key: string;
  receiver: string;
  city: string;
}

export const MAX_PIX_KEY_LENGTH = 77;
export const MAX_RECEIVER_LENGTH = 25;
export const MAX_CITY_LENGTH = 15;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RANDOM_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isCpf(digits: string) {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  return [9, 10].every((length) => {
    const sum = [...digits.slice(0, length)].reduce((total, digit, i) => total + Number(digit) * (length + 1 - i), 0);
    return ((sum * 10) % 11) % 10 === Number(digits[length]);
  });
}

/** Key in the format the banks expect, or null when it cannot be one. Phones need the +55 prefix. */
export function normalizePixKey(input: string): string | null {
  const value = input.trim();
  if (EMAIL.test(value)) return value.length <= MAX_PIX_KEY_LENGTH ? value.toLowerCase() : null;
  if (RANDOM_KEY.test(value)) return value.toLowerCase();

  if (value.startsWith('+')) {
    const phone = `+${value.replace(/\D/g, '')}`;
    return /^\+55\d{10,11}$/.test(phone) ? phone : null;
  }

  const digits = value.replace(/[.\-/\s]/g, '');
  return isCpf(digits) || /^\d{14}$/.test(digits) ? digits : null;
}

/** BR Code text fields only accept plain ASCII. */
export const toBrCodeText = (value: string, maxLength: number) =>
  value
    .normalize('NFD')
    .replace(/[^\x20-\x7e]/g, '')
    .trim()
    .slice(0, maxLength);

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`;

/** CRC-16/CCITT-FALSE, as four uppercase hexadecimal digits. */
export function crc16(text: string) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixPayload({ key, receiver, city, amountCents, txid }: PixConfig & { amountCents: number; txid: string }) {
  const body = [
    field('00', '01'),
    field('26', field('00', 'br.gov.bcb.pix') + field('01', key)),
    field('52', '0000'),
    field('53', '986'),
    amountCents > 0 ? field('54', (amountCents / 100).toFixed(2)) : '',
    field('58', 'BR'),
    field('59', toBrCodeText(receiver, MAX_RECEIVER_LENGTH)),
    field('60', toBrCodeText(city, MAX_CITY_LENGTH)),
    field('62', field('05', txid.replace(/[^a-z0-9]/gi, '').slice(0, 25) || '***')),
    '6304'
  ].join('');

  return body + crc16(body);
}
