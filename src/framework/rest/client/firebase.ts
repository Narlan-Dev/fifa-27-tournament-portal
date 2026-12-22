import type { Auth } from 'firebase/auth';

import { FIREBASE_API, FIREBASE_AUTH_EMULATOR_URL, FIREBASE_USE_EMULATOR } from 'config';
import { setAuthTokenProvider } from './http-client';

let authPromise: Promise<Auth> | undefined;

export function getFirebaseAuth(): Promise<Auth> {
  authPromise ??= (async () => {
    const [{ initializeApp }, { getAuth, connectAuthEmulator }] = await Promise.all([import('firebase/app'), import('firebase/auth')]);

    const auth = getAuth(initializeApp(FIREBASE_API));
    if (FIREBASE_USE_EMULATOR) connectAuthEmulator(auth, FIREBASE_AUTH_EMULATOR_URL, { disableWarnings: true });

    setAuthTokenProvider(async () => (auth.currentUser ? auth.currentUser.getIdToken() : null));
    return auth;
  })().catch((error: unknown) => {
    authPromise = undefined;
    throw error;
  });

  return authPromise;
}
