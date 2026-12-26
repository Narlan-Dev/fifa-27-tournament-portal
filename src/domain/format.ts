/** What the organizer decides about the tournament: groups, who advances, the knockout and the prizes. */
import { MAX_ADVANCING, MAX_GROUP_SIZE, MAX_GROUPS, MAX_PRIZE_PLACES, MAX_QUALIFIERS, MIN_QUALIFIERS } from 'constants/tournament';
import { PRIZE_SHARES } from 'constants/prizes';

import { TournamentConfig } from 'types/tournament';

export const DEFAULT_CONFIG: TournamentConfig = { groupCount: 4, advancing: 2, format: 'double', prizeShares: [...PRIZE_SHARES] };

const isNode = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const integer = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;

export function normalizeConfig(raw: unknown): TournamentConfig {
  const node = isNode(raw) ? raw : {};
  const shares = isNode(node.prizeShares)
    ? Object.values(node.prizeShares).filter((share): share is number => typeof share === 'number')
    : [];
  return {
    groupCount: integer(node.groupCount, 1, MAX_GROUPS, DEFAULT_CONFIG.groupCount),
    advancing: integer(node.advancing, 1, MAX_ADVANCING, DEFAULT_CONFIG.advancing),
    format: node.format === 'single' ? 'single' : 'double',
    prizeShares: shares.length ? shares.slice(0, MAX_PRIZE_PLACES) : [...DEFAULT_CONFIG.prizeShares]
  };
}

export const qualifierCount = ({ groupCount, advancing }: TournamentConfig) => groupCount * advancing;

export interface ConfigProblem {
  /** Message id. */
  id: string;
  values?: Record<string, number>;
}

/** Why this format cannot be played by that many people, or null when it can. */
export function configProblem(config: TournamentConfig, playerCount: number): ConfigProblem | null {
  const qualifiers = qualifierCount(config);
  const smallest = Math.floor(playerCount / config.groupCount);

  if (qualifiers < MIN_QUALIFIERS) return { id: 'format.error.fewQualifiers', values: { min: MIN_QUALIFIERS } };
  if (qualifiers > MAX_QUALIFIERS) return { id: 'format.error.manyQualifiers', values: { max: MAX_QUALIFIERS } };
  if (smallest < 2) return { id: 'format.error.smallGroups', values: { groups: config.groupCount, players: playerCount } };
  if (config.advancing > smallest) return { id: 'format.error.advancing', values: { smallest } };
  if (Math.ceil(playerCount / config.groupCount) > MAX_GROUP_SIZE) return { id: 'format.error.bigGroups', values: { max: MAX_GROUP_SIZE } };
  if (config.prizeShares.some((share) => !Number.isInteger(share) || share < 1)) return { id: 'format.error.shareValue' };
  const sum = config.prizeShares.reduce((total, share) => total + share, 0);
  return sum === 100 ? null : { id: 'format.error.shareSum', values: { sum } };
}

/** A starting point for that many players: groups of about four, two advancing. */
export function suggestConfig(playerCount: number, prizeShares: number[]): TournamentConfig {
  const groupCount = playerCount >= 24 ? 8 : playerCount >= 12 ? 4 : playerCount >= 6 ? 2 : 1;
  return { groupCount, advancing: groupCount === 1 ? Math.min(4, playerCount) : 2, format: 'double', prizeShares };
}
