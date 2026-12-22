import { useRegistrationsQuery } from 'framework/rest/signup';
import useAuth from './useAuth';

/** How many registrations are waiting for the organizer (always 0 for visitors). */
export default function usePendingRegistrations() {
  const { isAdmin } = useAuth();
  const { data } = useRegistrationsQuery(isAdmin);
  return isAdmin ? (data?.filter((registration) => registration.status === 'pending').length ?? 0) : 0;
}
