/** What the API needs from the Realtime Database. It has no administrator key: the rules decide. */
export interface NewRegistration {
  name: string;
  /** Digits only; empty when not informed. */
  phone: string;
  receiptType: string;
}

export interface Database {
  /** Signs in with the service account: the rules let nobody else create one. */
  createRegistration(id: string, registration: NewRegistration): Promise<void>;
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

export function createDatabase(databaseURL: string, request: typeof fetch = fetch, serviceToken?: () => Promise<string>): Database {
  const call = (path: string, params: Record<string, string> = {}, init: RequestInit = {}) => {
    const url = new URL(databaseURL);
    url.pathname = `${url.pathname.replace(/\/+$/, '')}${ROOT}${path}.json`;
    Object.entries(params).forEach(([name, value]) => url.searchParams.set(name, value));
    return request(url, { ...init, signal: AbortSignal.timeout(8000) });
  };

  const value = async (path: string) => {
    const response = await call(path);
    if (!response.ok) throw new Error(`database read ${path} failed: HTTP ${response.status}`);
    return (await response.json()) as unknown;
  };

  return {
    async createRegistration(id, { name, phone, receiptType }) {
      if (!serviceToken) throw new Error('service account not configured');
      const record = { name, ...(phone && { phone }), receiptType, status: 'pending', createdAt: { '.sv': 'timestamp' } };
      const response = await call(`/registrations/${id}`, { auth: await serviceToken() }, { method: 'PUT', body: JSON.stringify(record) });
      if (!response.ok) throw new Error(`registration was not created: HTTP ${response.status}`);
    },
    isSignupOpen: async () => (await value('/signup/open')) === true,
    registrationExists: async (id) => (await value(`/registrations/${id}/status`)) !== null,
    /**
     * The user id comes from the token unverified, but the database validates the signature and only lets
     * an account read its own organizer flag: a forged token gets nothing.
     */
    async isAdmin(idToken) {
      const uid = userIdOf(idToken);
      if (!uid) return false;
      const response = await call(`/admins/${uid}`, { auth: idToken });
      return response.ok && (await response.json()) === true;
    }
  };
}
