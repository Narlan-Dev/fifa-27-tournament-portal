export const LOCALE = 'pt-BR';

export const PUBLIC_URL = import.meta.env.VITE_APP_PUBLIC_URL;

export const FIREBASE_API = {
  apiKey: import.meta.env.VITE_APP_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_APP_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_APP_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_APP_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_APP_FIREBASE_APP_ID
};

export const FIREBASE_USE_EMULATOR = import.meta.env.VITE_APP_FIREBASE_USE_EMULATOR === 'true';
export const FIREBASE_AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
