export type Score = [number, number];

const SCORE_PATTERN = /^(\d+)\s*[xX×–-]\s*(\d+)$/;

/** Parses "3-1", "3x1", "3 × 1"... Returns null while the text is not a complete score. */
export function parseScore(text: string | null | undefined): Score | null {
  const match = String(text ?? '')
    .trim()
    .match(SCORE_PATTERN);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** Characters the database rules accept in a score field. */
export const sanitizeScoreInput = (text: string) => text.replace(/[^0-9xX×– -]/g, '');
