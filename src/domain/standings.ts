import { groupFixtures } from './schedule';
import { parseScore } from './score';

export interface PlayerStats {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface Standings {
  ranking: string[];
  stats: Record<string, PlayerStats>;
  hasResults: boolean;
}

const emptyStats = (): PlayerStats => ({
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  goalDifference: 0,
  points: 0
});

function register(stats: PlayerStats, scored: number, conceded: number) {
  stats.played += 1;
  stats.goalsFor += scored;
  stats.goalsAgainst += conceded;
  stats.goalDifference = stats.goalsFor - stats.goalsAgainst;
  if (scored > conceded) {
    stats.wins += 1;
    stats.points += 3;
  } else if (scored < conceded) {
    stats.losses += 1;
  } else {
    stats.draws += 1;
    stats.points += 1;
  }
}

/** Ranking by points, then goal difference, then goals scored. */
export function computeStandings(players: string[], scores: string[]): Standings {
  const stats: Record<string, PlayerStats> = Object.fromEntries(players.map((player) => [player, emptyStats()]));
  let hasResults = false;

  groupFixtures(players).forEach(([home, away], index) => {
    const score = parseScore(scores[index]);
    if (!score) return;
    hasResults = true;
    register(stats[home], score[0], score[1]);
    register(stats[away], score[1], score[0]);
  });

  const ranking = [...players].sort(
    (a, b) =>
      stats[b].points - stats[a].points || stats[b].goalDifference - stats[a].goalDifference || stats[b].goalsFor - stats[a].goalsFor
  );

  return { ranking, stats, hasResults };
}
