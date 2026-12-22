/** Payment receipts: the browser and the API (server/) enforce the same limits. */
export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export type ReceiptType = (typeof RECEIPT_TYPES)[number];

/** Size limit when the server has no ATTACHMENT_MAX_SIZE_MB. */
export const DEFAULT_RECEIPT_MAX_SIZE_MB = 10;
/** Highest value the variable accepts; nginx (client_max_body_size) sits just above it. */
export const RECEIPT_MAX_SIZE_MB_CEILING = 20;
/** Longest side of a photo after the browser shrinks it; enough to read a receipt. */
export const MAX_RECEIPT_IMAGE_SIDE = 1600;
