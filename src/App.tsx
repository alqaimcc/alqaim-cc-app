import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { PlayersPage } from './pages/PlayersPage';
import { MatchesPage } from './pages/MatchesPage';
import { ScorerPage } from './pages/ScorerPage';
import { OverlayPage } from './pages/OverlayPage';
import { useClubStore } from './store/useClubStore';

function AppShell() {
  const store = useClubStore();
  const location = useLocation();
  const isPureOverlay =
    location.pathname === '/overlay' && new URLSearchParams(location.search).get('pure') === '1';

  const isAuthenticated = !store.isFirebaseConfigured || Boolean(store.user);
  const isAdmin = isAuthenticated && store.userRole === 'admin';

  return (
    <div className="min-h-screen">
      {!isPureOverlay && (
        <Navbar
          user={store.user}
          userRole={store.userRole}
          isFirebaseConfigured={store.isFirebaseConfigured}
          onSwitchRole={store.switchLocalRole}
          onSignInEmail={store.signInWithEmail}
          onSignInGoogle={store.signInWithGoogle}
          onSignOut={store.signOutUser}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <PlayersPage
              players={store.players}
              canEdit={isAdmin}
              onAddPlayer={store.addPlayer}
            />
          }
        />
        <Route
          path="/players"
          element={
            <PlayersPage
              players={store.players}
              canEdit={isAdmin}
              onAddPlayer={store.addPlayer}
            />
          }
        />
        <Route
          path="/matches"
          element={
            <MatchesPage
              matches={store.matches}
              players={store.players}
              teams={store.teams}
            />
          }
        />
        <Route
          path="/scorer"
          element={
            <ScorerPage
              user={store.user}
              userRole={store.userRole}
              isFirebaseConfigured={store.isFirebaseConfigured}
              bundle={store.bundle}
              teams={store.teams}
              players={store.players}
              onDispatch={store.dispatchEvent}
              onUndo={store.undoLast}
              onStartNewMatch={store.startNewMatch}
              onStartSecondInnings={store.startSecondInnings}
              onFinalizeMatch={store.finalizeAndSaveMatch}
              onAddTeam={store.addTeam}
              onAddPlayer={store.addPlayer}
            />
          }
        />
        <Route
          path="/overlay"
          element={
            <OverlayPage
              bundle={store.bundle}
              players={store.players}
              teams={store.teams}
              isAdmin={isAdmin}
              userRole={store.userRole}
              onUpdateTicker={(tickerText) => store.updateMeta({ tickerText })}
            />
          }
        />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
