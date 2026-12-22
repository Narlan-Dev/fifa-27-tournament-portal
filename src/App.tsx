import { RouterProvider } from 'react-router/dom';

import { Toaster } from 'sonner';

import Locales from 'components/Locales';
import ConfirmProvider from 'components/modal/ConfirmProvider';
import AuthProvider from 'contexts/auth/AuthProvider';
import QueryProvider from 'framework/rest/client/query-provider';
import router from 'routes';
import ThemeCustomization from 'themes';

export default function App() {
  return (
    <ThemeCustomization>
      <Locales>
        <QueryProvider>
          <AuthProvider>
            <ConfirmProvider>
              <RouterProvider router={router} />
            </ConfirmProvider>
          </AuthProvider>
        </QueryProvider>
      </Locales>
      <Toaster
        position="bottom-right"
        toastOptions={{ unstyled: true, classNames: { toast: 'toast', error: 'is-error', actionButton: 'toast-action' } }}
      />
    </ThemeCustomization>
  );
}
