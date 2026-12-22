import { createBrowserRouter } from 'react-router';

import SimpleLayout from 'layout/Simple';
import NotFoundPage from 'pages/maintenance/404';
import SignupPage from 'pages/signup';
import TournamentPage from 'pages/tournament';

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <SimpleLayout />,
      children: [
        { index: true, element: <TournamentPage /> },
        // Organizer shortcut: the same page with the login already open.
        { path: 'admin', element: <TournamentPage openLogin /> },
        { path: 'inscricao', element: <SignupPage /> },
        { path: '*', element: <NotFoundPage /> }
      ]
    }
  ],
  { basename: import.meta.env.VITE_APP_BASE_NAME }
);

export default router;
