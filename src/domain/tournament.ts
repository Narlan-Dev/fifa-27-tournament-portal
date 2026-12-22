import { DEFAULT_PLAYER_NAMES, GROUP_LETTERS, KNOCKOUT_MATCH_IDS } from 'constants/tournament';
import { parseScore } from './score';

import { GroupLetter, MatchId, Tournament, TournamentPatch, TournamentSnapshot } from 'types/tournament';

type Node = Record<string, unknown>;

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Realtime Database returns lists as arrays or as objects with numeric keys, and drops empty ones. */
function toList(value: unknown): string[] {
  if (!isNode(value)) return [];
  const list: string[] = [];
  for (const [key, item] of Object.entries(value)) list[Number(key)] = text(item);
  return Array.from(list, (item) => item ?? '');
}

const byGroup = <T>(build: (letter: GroupLetter) => T) =>
  Object.fromEntries(GROUP_LETTERS.map((letter) => [letter, build(letter)])) as Record<GroupLetter, T>;

const byMatch = <T>(build: (id: MatchId) => T) => Object.fromEntries(KNOCKOUT_MATCH_IDS.map((id) => [id, build(id)])) as Record<MatchId, T>;

/** Turns whatever is stored (or nothing) into a complete, well-typed snapshot. */
export function normalizeTournament(raw: unknown): TournamentSnapshot {
  const node: Node = isNode(raw) ? raw : {};
  const groups = isNode(node.groups) ? node.groups : {};
  const groupScores = isNode(node.groupScores) ? node.groupScores : {};
  const knockoutScores = isNode(node.knockoutScores) ? node.knockoutScores : {};
  const names = toList(node.playerNames).map((name, index) => name.trim() || `Jogador ${index + 1}`);

  return {
    playerNames: names.length ? names : [...DEFAULT_PLAYER_NAMES],
    groups: byGroup((letter) => toList(groups[letter]).filter(Boolean)),
    groupScores: byGroup((letter) => toList(groupScores[letter])),
    knockoutScores: byMatch((id) => text(knockoutScores[id])),
    updatedAt: typeof node.updatedAt === 'number' ? node.updatedAt : null
  };
}

function setPath(node: unknown, [head, ...rest]: string[], value: unknown): unknown {
  const copy = { ...(isNode(node) ? node : {}) } as Node;
  const next = rest.length ? setPath(copy[head], rest, value) : value;
  if (next === null || next === undefined) delete copy[head];
  else copy[head] = next;
  return copy;
}

/** Applies a database update locally, so the screen reflects an edit before the server confirms it. */
export function applyPatch(snapshot: TournamentSnapshot, patch: TournamentPatch): TournamentSnapshot {
  let node: unknown = snapshot;
  for (const [path, value] of Object.entries(patch)) node = setPath(node, path.split('/'), value);
  return { ...normalizeTournament(node), updatedAt: snapshot.updatedAt };
}

export const hasAnyScore = ({ groupScores, knockoutScores }: Tournament) =>
  GROUP_LETTERS.some((letter) => groupScores[letter].some((score) => parseScore(score))) ||
  KNOCKOUT_MATCH_IDS.some((id) => parseScore(knockoutScores[id]));

export const hasDraw = ({ groups }: Tournament) => GROUP_LETTERS.some((letter) => groups[letter].length > 0);

/** True when the roster was edited after the groups were drawn. */
export function isDrawOutdated(tournament: Tournament) {
  const drawn = GROUP_LETTERS.flatMap((letter) => tournament.groups[letter]).sort();
  const roster = [...tournament.playerNames].sort();
  return hasDraw(tournament) && JSON.stringify(drawn) !== JSON.stringify(roster);
}

/** Standings are keyed by name, so two players cannot share one. */
export const isNameTaken = (names: string[], name: string, ignoreIndex = -1) =>
  names.some((other, index) => index !== ignoreIndex && other.localeCompare(name, 'pt-BR', { sensitivity: 'accent' }) === 0);

export function nextPlayerName(names: string[], base: string) {
  let candidate = base;
  for (let n = 2; isNameTaken(names, candidate); n++) candidate = `${base} ${n}`;
  return candidate;
}
