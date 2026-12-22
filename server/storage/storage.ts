import type { ReceiptType } from '../../src/constants/receipts.ts';

export interface ReceiptLink {
  url: string;
  contentType: string;
}

export interface ReceiptStorage {
  upload(key: string, body: Buffer, contentType: ReceiptType): Promise<void>;
  /** Short-lived link to show the file, or null when there is none. */
  getInlineLink(key: string): Promise<ReceiptLink | null>;
  delete(key: string): Promise<void>;
}
