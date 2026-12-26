import { ReactNode } from 'react';

import { FormattedMessage } from 'react-intl';

interface AudienceProps {
  organizer: string;
  visitor: string;
  values?: Record<string, string | number>;
}

/** Both variants are in the DOM so that printing always shows the organizer wording. */
export default function Audience({ organizer, visitor, values }: AudienceProps): ReactNode {
  return (
    <>
      <span className="organizer-only">
        <FormattedMessage id={organizer} values={values} />
      </span>
      <span className="visitor-only">
        <FormattedMessage id={visitor} values={values} />
      </span>
    </>
  );
}
