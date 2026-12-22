import { useCallback, useState } from 'react';

const IDS_KEY = 'fifa-tournament.registrations';
const DRAFT_KEY = 'fifa-tournament.signup-draft';

export interface SignupDraft {
  id: string;
  name: string;
  phone: string;
  step: 'details' | 'payment';
}

function read<T>(key: string, isValid: (value: unknown) => boolean): T | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isValid(value) ? (value as T) : null;
  } catch {
    return null;
  }
}

const write = (key: string, value: unknown) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing may block storage: the flow still works, it just is not remembered.
  }
};

const readIds = () => read<string[]>(IDS_KEY, (value) => Array.isArray(value) && value.every((id) => /^[0-9a-f]{32}$/.test(id))) ?? [];

/** What this device remembers: the registrations it sent and the one being filled in. */
export default function useMyRegistrations() {
  const [ids, setIds] = useState(readIds);

  const add = useCallback((id: string) => {
    const next = [...readIds().filter((other) => other !== id), id];
    write(IDS_KEY, next);
    setIds(next);
  }, []);

  const forget = useCallback((id: string) => {
    const next = readIds().filter((other) => other !== id);
    write(IDS_KEY, next.length ? next : null);
    setIds(next);
  }, []);

  return { ids, add, forget };
}

export const readDraft = () =>
  read<SignupDraft>(DRAFT_KEY, (value) => {
    const draft = value as SignupDraft | null;
    return typeof draft?.id === 'string' && typeof draft.name === 'string' && typeof draft.phone === 'string';
  });

export const saveDraft = (draft: SignupDraft | null) => write(DRAFT_KEY, draft);
