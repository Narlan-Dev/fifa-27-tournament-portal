import { GROUP_LETTERS } from 'constants/tournament';

import { GroupLetter } from 'types/tournament';

/** Fisher–Yates shuffle split into balanced groups. */
export function drawGroups(playerNames: string[], random: () => number = Math.random): Record<GroupLetter, string[]> {
  const shuffled = [...playerNames];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const baseSize = Math.floor(shuffled.length / GROUP_LETTERS.length);
  const remainder = shuffled.length % GROUP_LETTERS.length;
  const groups = {} as Record<GroupLetter, string[]>;
  let start = 0;
  GROUP_LETTERS.forEach((letter, index) => {
    const size = baseSize + (index < remainder ? 1 : 0);
    groups[letter] = shuffled.slice(start, start + size);
    start += size;
  });
  return groups;
}
