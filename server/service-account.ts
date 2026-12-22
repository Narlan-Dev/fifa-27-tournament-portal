/**
 * The service's own Firebase account. The database rules let it create registrations and nothing else,
 * so the server holds no administrator key.
 */
export interface ServiceAccountConfig {
  email: string;
  password: string;
  /** Public identifier of the web app. */
  apiKey: string;
  /** host:port of the Auth emulator; only in the sandbox. */
  emulatorHost?: string;
}

// Firebase ID tokens last one hour.
const TOKEN_LIFETIME_MS = 50 * 60_000;

export function createServiceSignIn(
  { email, password, apiKey, emulatorHost }: ServiceAccountConfig,
  request: typeof fetch = fetch,
  now: () => number = Date.now
) {
  const host = emulatorHost ? `http://${emulatorHost}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
  let cached: { token: string; expiresAt: number } | null = null;

  return async function getToken() {
    if (cached && now() < cached.expiresAt) return cached.token;

    const response = await request(`${host}/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
      signal: AbortSignal.timeout(8000)
    });
    const data = (await response.json()) as { idToken?: string; error?: { message?: string } };
    if (!response.ok || !data.idToken) throw new Error(`service sign-in failed: ${data.error?.message ?? response.status}`);

    cached = { token: data.idToken, expiresAt: now() + TOKEN_LIFETIME_MS };
    return cached.token;
  };
}
