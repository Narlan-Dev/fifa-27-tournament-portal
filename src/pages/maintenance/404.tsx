import { FormattedMessage } from 'react-intl';
import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <h1>
        <FormattedMessage id="notFound.title" />
      </h1>
      <Link className="btn btn-primary" to="/">
        <FormattedMessage id="notFound.back" />
      </Link>
    </main>
  );
}
