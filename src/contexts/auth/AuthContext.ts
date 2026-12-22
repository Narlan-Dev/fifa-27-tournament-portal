import { createContext } from 'react';

export interface AuthContextValue {
  isAdmin: boolean;
  email: string | null;
  /** Loads the Firebase Auth SDK; visitors never download it. */
  activate: () => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
