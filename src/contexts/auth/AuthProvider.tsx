import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { AuthContext } from './AuthContext';
import { signOutOrganizer } from 'framework/rest/auth';
import client from 'framework/rest/client';
import { getFirebaseAuth } from 'framework/rest/client/firebase';

const SESSION_HINT_KEY = 'fifa-tournament.organizer';

const INITIAL_STATE = { isAdmin: false, email: null as string | null };

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(() => localStorage.getItem(SESSION_HINT_KEY) === '1');
  const [state, setState] = useState(INITIAL_STATE);

  useEffect(() => {
    if (!active) return;
    let mounted = true;
    let check = 0;
    let unsubscribe: (() => void) | undefined;

    Promise.all([getFirebaseAuth(), import('firebase/auth')])
      .then(([auth, { onIdTokenChanged }]) => {
        if (!mounted) return;
        unsubscribe = onIdTokenChanged(auth, async (user) => {
          const current = ++check;
          // null = could not verify (offline): keep what we knew instead of demoting the organizer.
          const isAdmin = user ? await client.admins.isAdmin(user.uid).catch(() => null) : false;
          if (!mounted || current !== check || isAdmin === null) return;
          setState({ isAdmin, email: isAdmin ? (user?.email ?? null) : null });
          if (isAdmin) localStorage.setItem(SESSION_HINT_KEY, '1');
          else if (!user) localStorage.removeItem(SESSION_HINT_KEY);
        });
      })
      .catch(() => setActive(false));

    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [active]);

  const activate = useCallback(() => setActive(true), []);

  const logout = useCallback(async () => {
    localStorage.removeItem(SESSION_HINT_KEY);
    setState(INITIAL_STATE);
    await signOutOrganizer();
  }, []);

  const value = useMemo(() => ({ ...state, activate, logout }), [state, activate, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
