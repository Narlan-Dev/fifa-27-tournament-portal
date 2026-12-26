import { ReactNode } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';

import ScoreInput from 'components/ScoreInput';
import { groupFixtures } from 'domain/schedule';
import { computeStandings } from 'domain/standings';
import useTournament from 'hooks/useTournament';
import StandingsTable from './StandingsTable';

import { GroupLetter } from 'types/tournament';

export default function GroupCard({ group }: { group: GroupLetter }) {
  const { formatMessage } = useIntl();
  const { tournament, canEdit, setGroupScore } = useTournament();
  const players = tournament.groups[group];
  const scores = tournament.groupScores[group];

  return (
    <div className="group">
      <div className="group-header">
        <h3>
          <FormattedMessage
            id="groups.name"
            values={{ group, letter: (chunks: ReactNode) => <span className="group-letter">{chunks}</span> }}
          />
        </h3>
        <span className="group-count">
          <FormattedMessage id="groups.playerCount" values={{ count: players.length }} />
        </span>
      </div>
      <div className="group-body">
        <table className="fixtures-table">
          <thead>
            <tr>
              <th scope="col">
                <FormattedMessage id="groups.player1" />
              </th>
              <th scope="col">
                <FormattedMessage id="groups.score" />
              </th>
              <th scope="col">
                <FormattedMessage id="groups.player2" />
              </th>
            </tr>
          </thead>
          <tbody>
            {groupFixtures(players).map(([home, away], index) => (
              <tr key={`${home}-${away}-${index}`}>
                <td className="player-name">{home}</td>
                <td className="score">
                  <ScoreInput
                    value={scores[index] ?? ''}
                    readOnly={!canEdit}
                    label={formatMessage({ id: 'groups.fixtureLabel' }, { home, away })}
                    onChange={(value) => setGroupScore(group, index, value)}
                  />
                </td>
                <td className="player-name">{away}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="standings">
        <StandingsTable standings={computeStandings(players, scores)} advancing={tournament.config.advancing} />
      </div>
    </div>
  );
}
