import { FormattedMessage } from 'react-intl';

import { Icon } from 'assets/icons';
import Audience from 'components/Audience';
import SectionHeader from 'components/SectionHeader';
import { GROUP_LETTERS } from 'constants/tournament';
import { isDrawOutdated } from 'domain/tournament';
import useTournament from 'hooks/useTournament';
import useTournamentActions from 'hooks/useTournamentActions';
import GroupCard from './GroupCard';
import Roster from './Roster';

export default function GroupsSection() {
  const { tournament, canEdit } = useTournament();
  const { groupCount, advancing } = tournament.config;
  // A draw made before the format changed elsewhere may still use other letters: show whatever has players.
  const letters = GROUP_LETTERS.filter((letter, index) => index < groupCount || tournament.groups[letter].length > 0);
  const { draw, resetNames } = useTournamentActions();

  return (
    <section className="section" id="players">
      <SectionHeader
        number="01"
        eyebrow={<Audience organizer="groups.eyebrow.organizer" visitor="groups.eyebrow.visitor" />}
        title={<Audience organizer="groups.title.organizer" visitor="groups.title.visitor" />}
        description={<Audience organizer="groups.description.organizer" visitor="groups.description.visitor" values={{ advancing }} />}
        actions={
          <>
            <button type="button" className="btn btn-primary" onClick={() => void draw()}>
              <Icon name="shuffle" />
              <FormattedMessage id="groups.draw" />
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => void resetNames()}>
              <Icon name="reset" />
              <FormattedMessage id="groups.resetNames" />
            </button>
          </>
        }
      />

      <Roster />

      <p className="hint">
        <Icon name="info" />
        <span>
          <FormattedMessage id={canEdit ? 'groups.hint.organizer' : 'groups.hint.visitor'} values={{ advancing }} />
        </span>
      </p>

      {isDrawOutdated(tournament) && (
        <p className="draw-notice" role="status">
          <FormattedMessage id="groups.outdated" />
        </p>
      )}

      <div className="groups">
        {letters.map((group) => (
          <GroupCard key={group} group={group} />
        ))}
      </div>
    </section>
  );
}
