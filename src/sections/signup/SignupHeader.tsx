import { FormattedMessage } from 'react-intl';
import { Link } from 'react-router';

export default function SignupHeader() {
  return (
    <header className="topline signup-topline">
      <Link className="brand" to="/">
        <svg className="brand-ball" aria-hidden="true">
          <use href="#i-ball" />
        </svg>
        <span className="brand-rule" aria-hidden="true" />
        <span className="brand-copy">
          <FormattedMessage id="brand.line1" />
          <br />
          <FormattedMessage id="brand.line2" />
        </span>
      </Link>
      <Link className="btn btn-ghost btn-sm" to="/">
        <FormattedMessage id="signup.back" />
      </Link>
    </header>
  );
}
