import { useMutation } from '@tanstack/react-query';

import client from './client';
import { getFirebaseAuth } from './client/firebase';
import { ApiError } from './client/http-client';

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export class NotAdminError extends Error {
  constructor() {
    super('Account without organizer access');
    this.name = 'NotAdminError';
  }
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'auth.error.invalidCredentials',
  'auth/invalid-email': 'auth.error.invalidCredentials',
  'auth/user-not-found': 'auth.error.invalidCredentials',
  'auth/wrong-password': 'auth.error.invalidCredentials',
  'auth/too-many-requests': 'auth.error.tooManyRequests',
  'auth/user-disabled': 'auth.error.disabled',
  'auth/weak-password': 'auth.error.weakPassword',
  'auth/network-request-failed': 'error.network'
};

export function getAuthErrorMessageId(error: unknown): string {
  if (error instanceof NotAdminError) return 'auth.error.forbidden';
  if (error instanceof ApiError) return error.code === 'network' ? 'error.network' : 'auth.error.generic';

  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return AUTH_ERROR_MESSAGES[code] ?? 'auth.error.generic';
}

export async function signOutOrganizer() {
  const [auth, { signOut }] = await Promise.all([getFirebaseAuth(), import('firebase/auth')]);
  await signOut(auth);
}

export const useLoginMutation = () =>
  useMutation<void, Error, LoginInput>({
    mutationFn: async ({ email, password }) => {
      const [auth, { signInWithEmailAndPassword }] = await Promise.all([getFirebaseAuth(), import('firebase/auth')]);
      const { user } = await signInWithEmailAndPassword(auth, email, password);

      let isAdmin = false;
      try {
        isAdmin = await client.admins.isAdmin(user.uid);
      } finally {
        if (!isAdmin) await signOutOrganizer();
      }
      if (!isAdmin) throw new NotAdminError();
    }
  });

export const useChangePasswordMutation = () =>
  useMutation<void, Error, ChangePasswordInput>({
    mutationFn: async ({ currentPassword, newPassword }) => {
      const [auth, { EmailAuthProvider, reauthenticateWithCredential, updatePassword }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth')
      ]);
      const user = auth.currentUser;
      if (!user?.email) throw new NotAdminError();
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
      await updatePassword(user, newPassword);
    }
  });
