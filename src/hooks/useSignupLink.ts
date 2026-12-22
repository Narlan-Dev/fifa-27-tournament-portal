import { acceptsSignups } from 'domain/registration';
import { useSignupSettingsQuery } from 'framework/rest/signup';
import useMyRegistrations from './useMyRegistrations';

/** Whether the landing page should point to the signup route, and with which label. */
export default function useSignupLink() {
  const { data } = useSignupSettingsQuery();
  const { ids } = useMyRegistrations();
  return { visible: ids.length > 0 || acceptsSignups(data), labelId: ids.length ? 'signup.cta.status' : 'signup.cta' };
}
