import { randomBytes } from 'node:crypto';

import type { ReceiptStorage } from './storage.ts';

/** Stand-in for R2 in the sandbox and in tests: files live only while the process runs. */
export function createMemoryStorage(publicPath = '/api/memory') {
  const files = new Map<string, { body: Buffer; contentType: string }>();
  const links = new Map<string, string>();

  const storage: ReceiptStorage = {
    async upload(key, body, contentType) {
      files.set(key, { body, contentType });
    },
    async getInlineLink(key) {
      const file = files.get(key);
      if (!file) return null;
      const token = randomBytes(16).toString('hex');
      links.set(token, key);
      return { url: `${publicPath}/${token}`, contentType: file.contentType };
    },
    async delete(key) {
      files.delete(key);
    }
  };

  return { ...storage, read: (token: string) => files.get(links.get(token) ?? '') ?? null };
}
