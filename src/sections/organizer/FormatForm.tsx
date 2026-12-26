import { FormEvent, useState } from 'react';

import { FormattedMessage } from 'react-intl';

import { PRIZE_SHARES } from 'constants/prizes';
import { MAX_ADVANCING, MAX_GROUPS, MAX_PRIZE_PLACES } from 'constants/tournament';
import { buildBracket } from 'domain/bracket';
import { configProblem, qualifierCount, suggestConfig } from 'domain/format';
import { groupFixtures } from 'domain/schedule';
import useTournament from 'hooks/useTournament';
import useTournamentActions from 'hooks/useTournamentActions';

import { TournamentConfig } from 'types/tournament';

/** Starting split for each number of paid places. */
const SHARES: Record<number, readonly number[]> = { 1: [100], 2: [60, 40], 3: [45, 30, 25], 4: PRIZE_SHARES };
const PLACES = ['champion', 'runnerUp', 'third', 'fourth'];

const range = (length: number) => Array.from({ length }, (_, i) => i + 1);

function groupSizes(playerCount: number, groupCount: number) {
  return Array.from({ length: groupCount }, (_, i) => Math.floor(playerCount / groupCount) + (i < playerCount % groupCount ? 1 : 0));
}

function Summary({ config, playerCount }: { config: TournamentConfig; playerCount: number }) {
  const sizes = groupSizes(playerCount, config.groupCount);
  const groupGames = sizes.reduce((total, size) => total + groupFixtures(Array.from({ length: size }, String)).length, 0);
  const qualifiers = qualifierCount(config);
  const knockout = buildBracket(config).matches.length;
  const byes = 2 ** Math.ceil(Math.log2(qualifiers)) - qualifiers;

  return (
    <p className="format-summary" role="status">
      <FormattedMessage
        id="format.summary"
        values={{
          groups: config.groupCount,
          sizes: [...new Set(sizes)].join(' ou '),
          qualifiers,
          games: groupGames + knockout,
          groupGames,
          knockout
        }}
      />
      {byes > 0 && (
        <>
          {' '}
          <FormattedMessage id="format.byes" values={{ count: byes }} />
        </>
      )}
    </p>
  );
}

function Fields({ saved }: { saved: TournamentConfig }) {
  const { tournament, canEdit } = useTournament();
  const { saveFormat } = useTournamentActions();
  const [config, setConfig] = useState(saved);
  const [saving, setSaving] = useState(false);
  const playerCount = tournament.playerNames.length;
  const problem = configProblem(config, playerCount);
  const change = (next: Partial<TournamentConfig>) => setConfig((current) => ({ ...current, ...next }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (problem) return;
    setSaving(true);
    await saveFormat(config);
    setSaving(false);
  };

  const select = (label: string, value: number, max: number, onChange: (value: number) => void) => (
    <label>
      <FormattedMessage id={label} />
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {range(max).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form className="drawer-form" onSubmit={(event) => void submit(event)}>
      <div className="drawer-form-row">
        {select('format.groups', config.groupCount, MAX_GROUPS, (groupCount) => change({ groupCount }))}
        {select('format.advancing', config.advancing, MAX_ADVANCING, (advancing) => change({ advancing }))}
      </div>
      <label>
        <FormattedMessage id="format.knockout" />
        <select value={config.format} onChange={(event) => change({ format: event.target.value === 'single' ? 'single' : 'double' })}>
          <FormattedMessage id="format.double">{(text) => <option value="double">{text}</option>}</FormattedMessage>
          <FormattedMessage id="format.single">{(text) => <option value="single">{text}</option>}</FormattedMessage>
        </select>
      </label>
      {select('format.places', config.prizeShares.length, MAX_PRIZE_PLACES, (places) => change({ prizeShares: [...SHARES[places]] }))}
      <div className="format-shares">
        {config.prizeShares.map((share, index) => (
          <label key={PLACES[index]}>
            <FormattedMessage id={`format.share.${PLACES[index]}`} />
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={share || ''}
              onChange={(event) =>
                change({ prizeShares: config.prizeShares.map((other, i) => (i === index ? Number(event.target.value) : other)) })
              }
            />
          </label>
        ))}
      </div>

      {problem ? (
        <p className="form-error" role="alert">
          <FormattedMessage id={problem.id} values={problem.values} />
        </p>
      ) : (
        <Summary config={config} playerCount={playerCount} />
      )}

      <div className="drawer-form-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={!canEdit || saving || problem !== null}>
          <FormattedMessage id="format.save" />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfig(suggestConfig(playerCount, config.prizeShares))}>
          <FormattedMessage id="format.suggest" values={{ count: playerCount }} />
        </button>
      </div>
    </form>
  );
}

export default function FormatForm() {
  const { tournament } = useTournament();
  // Remounts when the stored format changes, so the fields always show what is saved.
  return <Fields key={JSON.stringify(tournament.config)} saved={tournament.config} />;
}
