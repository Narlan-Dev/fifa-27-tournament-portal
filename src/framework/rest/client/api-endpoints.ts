/** Namespace inside the shared Realtime Database (other apps live next to it). */
const ROOT = '/fifa_tournament';

export const API_ENDPOINTS = {
  ROOT,
  TOURNAMENT: `${ROOT}/tournament`,
  ADMINS: `${ROOT}/admins`,
  SIGNUP: `${ROOT}/signup`,
  REGISTRATIONS: `${ROOT}/registrations`
};
