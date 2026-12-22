/** What the API needs to know from the Realtime Database. It has no key of its own: the rules decide. */
export interface Database {
  isSignupOpen(): Promise<boolean>;
  registrationExists(id: string): Promise<boolean>;
  isAdmin(idToken: string): Promise<boolean>;
}

const ROOT = '/fifa_tournament';

function userIdOf(idToken: string): string | null {
  try {
    const payload: unknown = JSON.parse(Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString());
    const { user_id, sub } = payload as { user_id?: unknown; sub?: unknown };
    const uid = user_id ?? sub;
    // It becomes part of a path: nothing that could point elsewhere.
    return typeof uid === 'string' && /^[\w-]{1,128}$/.test(uid) ? uid : null;
  } catch {
    return null;
  }
}

export function createDatabase(databaseURL: string, request: typeof fetch = fetch): Database {
  const read = (path: string, params: Record<string, string> = {}) => {
    const url = new URL(databaseURL);
    url.pathname = `${url.pathname.replace(/\/+$/, '')}${ROOT}${path}.json`;
    Object.entries(params).forEach(([name, value]) => url.searchParams.set(name, value));
    return request(url, { signal: AbortSignal.timeout(8000) });
  };

  const value = async (path: string) => {
    const response = await read(path);
    if (!response.ok) throw new Error(`database read ${path} failed: HTTP ${response.status}`);
    return (await response.json()) as unknown;
  };

  return {
    isSignupOpen: async () => (await value('/signup/open')) === true,
    registrationExists: async (id) => (await value(`/registrations/${id}/status`)) !== null,
    /**
     * The user id comes from the token unverified, but the database validates the signature and only lets
     * an account read its own organizer flag: a forged token gets nothing.
     */
    async isAdmin(idToken) {
      const uid = userIdOf(idToken);
      if (!uid) return false;
      const response = await read(`/admins/${uid}`, { auth: idToken });
      return response.ok && (await response.json()) === true;
    }
  };
}
