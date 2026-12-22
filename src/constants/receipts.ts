/** Payment receipts: the browser and the API (server/) enforce the same limits. */
export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export type ReceiptType = (typeof RECEIPT_TYPES)[number];

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
/** Longest side of a photo after the browser shrinks it; enough to read a receipt. */
export const MAX_RECEIPT_IMAGE_SIDE = 1600;
