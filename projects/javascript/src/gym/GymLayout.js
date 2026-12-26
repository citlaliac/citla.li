import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import GymLoginPage from './GymLoginPage';
import GymWeekPage from './GymWeekPage';
import GymStatsPage from './GymStatsPage';
import { GymAuthError, getGymToken, setGymToken } from './gymApi';
import { useSEO } from '../hooks/useSEO';
import '../styles/GymPage.css';

const TOAST_MS = 3500;

/**
 * /gym/* shell: password gate, error toast, and bottom nav between the
 * weekly checklist (/gym) and stats (/gym/stats).
 */
function GymLayout() {
  const [token, setToken] = useState(() => getGymToken());
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const location = useLocation();

  useSEO({
    title: 'Gym | citla.li',
    description: 'Private weekly workout tracker.',
    canonicalUrl: 'https://citla.li/gym',
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const signOut = useCallback(() => {
    setGymToken(null);
    setToken(null);
  }, []);

  // Expired sessions bounce to login; anything else shows a short toast.
  const handleError = useCallback(
    (err) => {
      if (err instanceof GymAuthError) {
        signOut();
        return;
      }
      setToast(err?.message || 'Something went wrong');
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(''), TOAST_MS);
    },
    [signOut]
  );

  if (!token) {
    return (
      <div className="gym-page">
        <GymLoginPage onSignedIn={() => setToken(getGymToken())} />
      </div>
    );
  }

  return (
    <div className="gym-page">
      <main className="gym-main">
        <Routes>
          <Route index element={<GymWeekPage onError={handleError} />} />
          <Route path="stats" element={<GymStatsPage onError={handleError} onSignOut={signOut} />} />
          <Route path="*" element={<Navigate to="/gym" replace />} />
        </Routes>
      </main>

      {toast && (
        <div className="gym-toast" role="status">
          {toast}
        </div>
      )}

      <nav className="gym-bottom-nav" aria-label="Gym sections">
        <NavLink to="/gym" end className="gym-nav-link">
          This week
        </NavLink>
        <NavLink to="/gym/stats" className="gym-nav-link">
          Stats
        </NavLink>
      </nav>
    </div>
  );
}

export default GymLayout;
