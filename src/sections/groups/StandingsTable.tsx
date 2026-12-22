import { FormattedMessage } from 'react-intl';

import { Standings } from 'domain/standings';
import { richText } from 'utils/rich-text';

const COLUMNS = ['position', 'player', 'played', 'points', 'goalDifference'];

export default function StandingsTable({ standings }: { standings: Standings }) {
  const { ranking, stats, hasResults } = standings;

  if (!ranking.length || !hasResults) {
    return (
      <span className="empty-note">
        <FormattedMessage id={ranking.length ? 'groups.noResults' : 'groups.empty'} />
      </span>
    );
  }

  return (
    <>
      <table>
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} scope="col">
                <FormattedMessage id={`standings.${column}`} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ranking.map((player, index) => (
            <tr key={player}>
              <td>{index + 1}º</td>
              <td>{player}</td>
              <td>{stats[player].played}</td>
              <td>
                <strong>{stats[player].points}</strong>
              </td>
              <td>
                {stats[player].goalDifference >= 0 ? '+' : ''}
                {stats[player].goalDifference}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="advance-note">
        <span className="advance-dot" aria-hidden="true" />
        <span>
          <FormattedMessage
            id={ranking[1] ? 'standings.advance' : 'standings.advanceOne'}
            values={{ ...richText, first: ranking[0], second: ranking[1] }}
          />
        </span>
      </p>
    </>
  );
}
