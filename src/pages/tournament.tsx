import { useCallback, useEffect, useState } from 'react';

import { FormattedMessage } from 'react-intl';

import TournamentProvider from 'contexts/tournament/TournamentProvider';
import useAuth from 'hooks/useAuth';
import useScrollReveal from 'hooks/useScrollReveal';
import useTournament from 'hooks/useTournament';
import BracketSection from 'sections/bracket/BracketSection';
import Footer from 'sections/footer/Footer';
import GroupsSection from 'sections/groups/GroupsSection';
import AdminBanner from 'sections/header/AdminBanner';
import Hero from 'sections/header/Hero';
import StatsBar from 'sections/header/StatsBar';
import Topbar from 'sections/header/Topbar';
import LoginDialog from 'sections/organizer/LoginDialog';
import OrganizerDrawer from 'sections/organizer/OrganizerDrawer';
import PrizesSection from 'sections/prizes/PrizesSection';

type Overlay = 'login' | 'drawer' | null;

// Blocks that fade in as they scroll into view.
const REVEALED = '.section-head, .roster-panel, .group, .bracket-block, .grand-final, .consolation-strip, .prize-panel, .footer';

function TournamentScreen({ initialOverlay }: { initialOverlay: Overlay }) {
  const { isAdmin } = useAuth();
  const { isError, retry } = useTournament();
  const [overlay, setOverlay] = useState<Overlay>(initialOverlay);
  const close = useCallback(() => setOverlay(null), []);
  const openPanel = useCallback(() => setOverlay('drawer'), []);
  useScrollReveal(REVEALED);

  // Visitor and organizer views share the markup; the body class switches what CSS shows.
  useEffect(() => {
    document.body.classList.toggle('is-organizer', isAdmin);
    document.body.classList.toggle('is-viewer', !isAdmin);
  }, [isAdmin]);

  return (
    <>
      <a className="skip-link" href="#players">
        <FormattedMessage id="skip.toGroups" />
      </a>
      <div className="page">
        <header className="hero">
          <Topbar onAccount={() => setOverlay(isAdmin ? 'drawer' : 'login')} />
          <AdminBanner onOpenPanel={openPanel} />
          {isError && (
            <div className="page-alert" role="alert">
              <FormattedMessage id="error.load" />
              <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>
                <FormattedMessage id="action.retry" />
              </button>
            </div>
          )}
          <Hero />
          <StatsBar />
        </header>
        <main>
          <GroupsSection />
          <BracketSection />
          <PrizesSection />
        </main>
        <Footer />
      </div>
      <LoginDialog open={overlay === 'login' && !isAdmin} onClose={close} onSuccess={openPanel} />
      {/* On /admin an organizer who is already signed in lands straight on the panel. */}
      <OrganizerDrawer open={overlay !== null && isAdmin} onClose={close} />
    </>
  );
}

export default function TournamentPage({ openLogin = false }: { openLogin?: boolean }) {
  return (
    <TournamentProvider>
      <TournamentScreen initialOverlay={openLogin ? 'login' : null} />
    </TournamentProvider>
  );
}
