import { GROUP_LETTERS } from 'constants/tournament';

import { GroupLetter } from 'types/tournament';

/** Fisher–Yates shuffle split into balanced groups; the letters not in use stay empty. */
export function drawGroups(playerNames: string[], groupCount: number, random: () => number = Math.random): Record<GroupLetter, string[]> {
  const shuffled = [...playerNames];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const baseSize = Math.floor(shuffled.length / groupCount);
  const remainder = shuffled.length % groupCount;
  const groups = {} as Record<GroupLetter, string[]>;
  let start = 0;
  GROUP_LETTERS.forEach((letter, index) => {
    const size = index < groupCount ? baseSize + (index < remainder ? 1 : 0) : 0;
    groups[letter] = shuffled.slice(start, start + size);
    start += size;
  });
  return groups;
}
