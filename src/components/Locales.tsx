import { ReactNode } from 'react';

import { IntlProvider } from 'react-intl';

import { LOCALE } from 'config';
import messages from 'utils/locales/pt-br.json';

export default function Locales({ children }: { children: ReactNode }) {
  return (
    <IntlProvider locale={LOCALE} messages={messages}>
      {children}
    </IntlProvider>
  );
}
