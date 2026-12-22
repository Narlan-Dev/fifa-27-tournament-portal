import { useContext } from 'react';

import { TournamentContext } from 'contexts/tournament/TournamentContext';

export default function useTournament() {
  const context = useContext(TournamentContext);
  if (!context) throw new Error('useTournament must be used inside <TournamentProvider>');
  return context;
}
