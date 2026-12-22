import { MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from 'constants/tournament';
import { isNameTaken } from './tournament';

import { Registration, RegistrationStatus, SignupSettings } from 'types/registration';
import { TournamentPatch } from 'types/tournament';

export const MIN_NAME_LENGTH = 2;

type Node = Record<string, unknown>;

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const STATUSES: RegistrationStatus[] = ['pending', 'approved', 'rejected'];

export const cleanName = (value: string) => value.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
export const phoneDigits = (value: string) => value.replace(/\D/g, '');

/** Message id of what is wrong with the field, or null when it is fine. */
export const nameError = (value: string) => (cleanName(value).length < MIN_NAME_LENGTH ? 'signup.error.name' : null);
export const phoneError = (value: string) => (value.trim() && !/^\d{10,13}$/.test(phoneDigits(value)) ? 'signup.error.phone' : null);

/** The key works as the password to read one registration, so it must not be guessable. */
export const newRegistrationId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

/** Short code sent along with the payment, so the organizer can match both. */
export const registrationCode = (id: string) => `FIFA${id.slice(0, 8).toUpperCase()}`;

export function normalizeRegistration(id: string, raw: unknown): Registration | null {
  if (!isNode(raw) || !text(raw.name)) return null;
  const status = STATUSES.find((known) => known === raw.status) ?? 'pending';
  return {
    id,
    name: text(raw.name),
    phone: text(raw.phone),
    status,
    receiptType: text(raw.receiptType),
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : null
  };
}

/** Oldest first: the order in which they should be answered. */
export const normalizeRegistrations = (raw: unknown): Registration[] =>
  Object.entries(isNode(raw) ? raw : {})
    .map(([id, value]) => normalizeRegistration(id, value))
    .filter((item): item is Registration => item !== null)
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));

export function normalizeSignupSettings(raw: unknown): SignupSettings {
  const node = isNode(raw) ? raw : {};
  const pix = isNode(node.pix) ? node.pix : {};
  const complete = text(pix.key) && text(pix.receiver) && text(pix.city);
  return {
    open: node.open === true,
    pix: complete ? { key: text(pix.key), receiver: text(pix.receiver), city: text(pix.city) } : null
  };
}

export const acceptsSignups = (settings: SignupSettings | undefined) => Boolean(settings?.open && settings.pix);

/**
 * Updates (relative to the app root) that approve a registration and put the player on the roster in
 * a single write. Someone already listed is only marked as approved.
 */
export function approvalPatch(playerNames: string[], { id, name }: Registration, timestamp: unknown) {
  const alreadyListed = isNameTaken(playerNames, name);
  if (!alreadyListed && playerNames.length >= MAX_PLAYERS) return null;

  const patch: TournamentPatch = {
    [`registrations/${id}/status`]: 'approved',
    [`registrations/${id}/decidedAt`]: timestamp
  };
  const roster = alreadyListed ? playerNames : [...playerNames, name];
  if (!alreadyListed) {
    patch['tournament/playerNames'] = roster;
    patch['tournament/updatedAt'] = timestamp;
  }
  return { patch, roster, added: !alreadyListed };
}

/** Takes an approval back; the player only leaves the roster if the approval had added them. */
export function revertPatch(playerNames: string[], { id, name }: Registration, added: boolean, timestamp: unknown) {
  const patch: TournamentPatch = {
    [`registrations/${id}/status`]: 'pending',
    [`registrations/${id}/decidedAt`]: null
  };
  const roster = added && playerNames.length > MIN_PLAYERS ? playerNames.filter((other) => other !== name) : playerNames;
  if (roster !== playerNames) {
    patch['tournament/playerNames'] = roster;
    patch['tournament/updatedAt'] = timestamp;
  }
  return { patch, roster };
}
