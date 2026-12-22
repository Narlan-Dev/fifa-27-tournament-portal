import type { ReceiptType } from '../../src/constants/receipts.ts';

const startsWith = (body: Buffer, bytes: number[], offset = 0) => bytes.every((byte, i) => body[offset + i] === byte);
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

/** Decided by the content, never by the name or the header the sender chose. */
export function detectReceiptType(body: Buffer): ReceiptType | null {
  if (startsWith(body, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(body, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(body, ascii('RIFF')) && startsWith(body, ascii('WEBP'), 8)) return 'image/webp';
  if (startsWith(body, ascii('%PDF-'))) return 'application/pdf';
  return null;
}
