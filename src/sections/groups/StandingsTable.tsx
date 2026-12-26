import { FormattedMessage, useIntl } from 'react-intl';

import { Standings } from 'domain/standings';
import { richText } from 'utils/rich-text';

const COLUMNS = ['position', 'player', 'played', 'points', 'goalDifference'];

export default function StandingsTable({ standings, advancing }: { standings: Standings; advancing: number }) {
  const { formatList } = useIntl();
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
            <tr key={player} className={index < advancing ? 'is-advancing' : undefined}>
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
            id="standings.advance"
            values={{
              ...richText,
              count: Math.min(advancing, ranking.length),
              names: formatList(ranking.slice(0, advancing), { type: 'conjunction' }) as string
            }}
          />
        </span>
      </p>
    </>
  );
}
