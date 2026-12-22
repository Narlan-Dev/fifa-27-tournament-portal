export type Fixture = [string, string];

// Stored scores are indexed by fixture position: changing this order would reassign saved results.
const FIXED_SCHEDULES: Record<number, [number, number][]> = {
  2: [[0, 1]],
  3: [
    [0, 1],
    [0, 2],
    [1, 2]
  ],
  4: [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3]
  ],
  5: [
    [0, 1],
    [2, 3],
    [4, 0],
    [1, 2],
    [3, 4]
  ]
};

/** Group-stage fixtures: every player plays twice (once in a group of two). */
export function groupFixtures(players: string[]): Fixture[] {
  if (players.length < 2) return [];
  const pairs = FIXED_SCHEDULES[players.length] ?? players.map((_, i): [number, number] => [i, (i + 1) % players.length]);
  return pairs.map(([a, b]) => [players[a], players[b]]);
}
