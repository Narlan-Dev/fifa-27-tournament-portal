import { FormattedMessage } from 'react-intl';

import { Icon } from 'assets/icons';
import { richText } from 'utils/rich-text';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="rules">
        <div className="rules-icon" aria-hidden="true">
          <Icon name="whistle" />
        </div>
        <p>
          <FormattedMessage id="footer.rules" values={richText} />
        </p>
      </div>
      <div className="footer-bar">
        <div className="footer-brand">
          <Icon name="ball" />
          <FormattedMessage id="brand.name" />
        </div>
        <button type="button" className="btn btn-print" onClick={() => window.print()}>
          <Icon name="printer" />
          <FormattedMessage id="footer.print" />
        </button>
      </div>
      <div className="grass-accent" aria-hidden="true">
        <svg viewBox="0 0 300 300" fill="none">
          <path d="M310 8C245 55 190 125 150 205C135 235 125 265 118 300" stroke="#F5FAF3" strokeWidth="14" strokeLinecap="round" />
        </svg>
      </div>
    </footer>
  );
}
