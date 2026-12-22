import { FormattedMessage, useIntl } from 'react-intl';
import { toast } from 'sonner';

import { Icon } from 'assets/icons';
import { PUBLIC_URL } from 'config';

export default function ShareLink() {
  const { formatMessage } = useIntl();
  const base = new URL(import.meta.env.BASE_URL, PUBLIC_URL || window.location.origin);
  const links = [
    ['drawer.share.table', base.href],
    ['drawer.share.signup', new URL('inscricao', base).href]
  ];

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast(formatMessage({ id: 'drawer.share.copied' }));
    } catch {
      // The clipboard API only exists on secure origins (HTTPS or localhost).
      toast.error(formatMessage({ id: 'drawer.share.copyFailed' }));
    }
  };

  return (
    <div className="share-links">
      {links.map(([label, url]) => (
        <div key={label}>
          <span className="share-label">
            <FormattedMessage id={label} />
          </span>
          <div className="share-link-row">
            <a className="share-link-url" href={url} target="_blank" rel="noopener">
              {url}
            </a>
            <button
              type="button"
              className="share-copy"
              onClick={() => void copy(url)}
              aria-label={`${formatMessage({ id: 'action.copy' })}: ${formatMessage({ id: label })}`}
            >
              <Icon name="copy" />
              <FormattedMessage id="action.copy" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
