import { ReactNode } from 'react';

import { useIntl } from 'react-intl';

import ScoreInput from 'components/ScoreInput';
import { GROUP_LETTERS } from 'constants/tournament';
import { groupFixtures } from 'domain/schedule';
import useSlotLabels from 'hooks/useSlotLabels';
import useTournament from 'hooks/useTournament';

interface RowProps {
  home: string;
  away: string;
  value: string;
  label: string;
  onChange: (value: string) => void;
  result?: ReactNode;
}

function Row({ home, away, value, label, onChange, result }: RowProps) {
  const { canEdit } = useTournament();

  return (
    <div className="panel-match">
      <span className="pm-player">{home}</span>
      <div>
        <ScoreInput value={value} label={label} readOnly={!canEdit} onChange={onChange} />
      </div>
      <span className="pm-player">{away}</span>
      {result && <span className="pm-result">{result}</span>}
    </div>
  );
}

function Block({ title, games, children }: { title: string; games: number; children: ReactNode }) {
  const { formatMessage } = useIntl();

  return (
    <div className="panel-block">
      <div className="panel-block-head">
        {title}
        <span>{formatMessage({ id: 'bracket.games' }, { count: games })}</span>
      </div>
      {children}
    </div>
  );
}

export default function ResultsPanel() {
  const { formatMessage } = useIntl();
  const slotLabels = useSlotLabels();
  const { tournament, bracket, matches, setGroupScore, setKnockoutScore } = useTournament();

  return (
    <div className="panel-results">
      {GROUP_LETTERS.slice(0, tournament.config.groupCount).map((group) => {
        const fixtures = groupFixtures(tournament.groups[group]);
        return (
          <Block key={group} title={formatMessage({ id: 'groups.title' }, { group })} games={fixtures.length}>
            {!fixtures.length && <div className="panel-match">{formatMessage({ id: 'drawer.results.noPlayers' })}</div>}
            {fixtures.map(([home, away], index) => (
              <Row
                key={`${home}-${away}-${index}`}
                home={home}
                away={away}
                value={tournament.groupScores[group][index] ?? ''}
                label={formatMessage({ id: 'groups.fixtureLabel' }, { home, away })}
                onChange={(value) => setGroupScore(group, index, value)}
              />
            ))}
          </Block>
        );
      })}

      <Block title={formatMessage({ id: 'bracket.title' })} games={bracket.matches.length}>
        {bracket.matches.map((item) => {
          const { id, title } = item;
          const match = matches[id];
          const [home, away] = slotLabels(item, match);
          return (
            <Row
              key={id}
              home={home}
              away={away}
              value={tournament.knockoutScores[id] ?? ''}
              label={formatMessage({ id: 'score.label' }, { match: formatMessage({ id: title.id }, { number: title.number }) })}
              onChange={(value) => setKnockoutScore(id, value)}
              result={
                match.winner
                  ? formatMessage({ id: 'result.winner' }, { name: match.winner })
                  : match.isDraw && formatMessage({ id: 'result.draw' })
              }
            />
          );
        })}
      </Block>
    </div>
  );
}
