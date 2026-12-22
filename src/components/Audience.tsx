import { ReactNode } from 'react';

import { FormattedMessage } from 'react-intl';

/** Both variants are in the DOM so that printing always shows the organizer wording. */
export default function Audience({ organizer, visitor }: { organizer: string; visitor: string }): ReactNode {
  return (
    <>
      <span className="organizer-only">
        <FormattedMessage id={organizer} />
      </span>
      <span className="visitor-only">
        <FormattedMessage id={visitor} />
      </span>
    </>
  );
}
