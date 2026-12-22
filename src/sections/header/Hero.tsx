import { FormattedMessage, useIntl } from 'react-intl';
import { Link } from 'react-router';

import { Icon } from 'assets/icons';
import { HeroBall, HeroTrophy } from 'assets/icons/illustrations';
import pitchGrass from 'assets/images/pitch-grass.jpg';
import useAuth from 'hooks/useAuth';
import useSignupLink from 'hooks/useSignupLink';
import { richText } from 'utils/rich-text';

export default function Hero() {
  const { formatMessage } = useIntl();
  const { isAdmin } = useAuth();
  const signup = useSignupLink();

  return (
    <div className="hero-grid">
      <div className="hero-copy">
        <p className="kicker">
          <FormattedMessage id="hero.kicker" />
        </p>
        <h1 className="display">
          <span className="display-top">
            <FormattedMessage id="hero.title.top" />
          </span>
          <span className="display-mid">
            <FormattedMessage id="hero.title.mid" />
          </span>
          <span className="display-pill-row">
            <span className="display-pill">
              <FormattedMessage id="hero.title.pill" />
            </span>
            <HeroTrophy />
          </span>
        </h1>
        <p className="hero-caption">
          <FormattedMessage id="hero.caption" values={richText} />
        </p>
        <div className="hero-actions">
          {signup.visible && (
            <Link className={`btn ${isAdmin ? 'btn-ghost' : 'btn-primary'}`} to="/inscricao">
              <FormattedMessage id={signup.labelId} /> <Icon name="arrow" />
            </Link>
          )}
          <a className="btn btn-primary organizer-cta" href="#players">
            <FormattedMessage id="hero.build" /> <Icon name="arrow" />
          </a>
          <a className="btn btn-ghost" href="#knockout">
            <FormattedMessage id="hero.viewBracket" />
          </a>
        </div>
      </div>

      <div className="hero-visual">
        <div className="pitch-card">
          <img src={pitchGrass} alt={formatMessage({ id: 'hero.pitchAlt' })} width="1400" height="527" />
          <HeroBall />
          <span className="pitch-tag">
            <FormattedMessage id="hero.pitchTag" />
          </span>
          <span className="pitch-script">
            <FormattedMessage id="hero.pitchScript" />
          </span>
        </div>
      </div>
    </div>
  );
}
