import { FormattedMessage, useIntl } from 'react-intl';

import { Icon } from 'assets/icons';
import { MAX_NAME_LENGTH } from 'constants/tournament';
import useTournament from 'hooks/useTournament';
import useTournamentActions from 'hooks/useTournamentActions';

export default function Roster() {
  const { formatMessage } = useIntl();
  const { tournament, canEdit } = useTournament();
  const { addPlayer, renamePlayer, removePlayer } = useTournamentActions();

  return (
    <div className="panel roster-panel">
      <div className="panel-head">
        <h3 className="panel-title">
          <Icon name="users" />
          <FormattedMessage id="roster.title" />
        </h3>
        <span className="panel-note">
          <FormattedMessage id="roster.note" />
        </span>
      </div>
      <div className="player-list">
        {tournament.playerNames.map((name, index) => (
          // Uncontrolled field: the name is saved when editing ends, and remounts when it changes elsewhere.
          <div className="player-item" key={`${index}-${name}`}>
            <span className="player-index" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <input
              type="text"
              defaultValue={name}
              maxLength={MAX_NAME_LENGTH}
              readOnly={!canEdit}
              tabIndex={canEdit ? 0 : -1}
              aria-label={formatMessage({ id: 'roster.playerLabel' }, { number: index + 1 })}
              onBlur={(event) => {
                if (!renamePlayer(index, event.target.value)) event.target.value = name;
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
            <button
              type="button"
              className="btn-remove"
              onClick={() => removePlayer(index)}
              aria-label={formatMessage({ id: 'roster.remove' }, { name })}
              title={formatMessage({ id: 'roster.remove' }, { name })}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="btn-add" onClick={addPlayer}>
        <Icon name="plus" />
        <FormattedMessage id="roster.add" />
      </button>
    </div>
  );
}
