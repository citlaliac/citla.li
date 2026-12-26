import React, { useState } from 'react';
import { gymStore, setGymToken } from './gymApi';
import { GYM_REMEMBER_DAYS, isGymDemo } from './gymConfig';

/**
 * Password gate for /gym. Uses the gym password if one is set on the server,
 * otherwise the same password as /finance.
 *
 * @param {{ onSignedIn: () => void }} props
 */
function GymLoginPage({ onSignedIn }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await gymStore.login(password, GYM_REMEMBER_DAYS);
      setGymToken(token);
      onSignedIn();
    } catch (err) {
      setError(err.message || 'Sign in failed');
      setBusy(false);
    }
  };

  return (
    <div className="gym-login">
      <h1 className="gym-login-title">Gym</h1>
      <p className="gym-login-copy">Tick it off.</p>
      {isGymDemo && <p className="gym-demo-banner">Demo mode: any password works, data stays in this browser</p>}
      <form className="gym-login-form" onSubmit={handleSubmit}>
        <label className="gym-label" htmlFor="gym-password">
          Password
        </label>
        <input
          id="gym-password"
          className="gym-input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p className="gym-error" role="alert">
            {error}
          </p>
        )}
        <button className="gym-btn gym-btn--primary" type="submit" disabled={busy || !password}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}

export default GymLoginPage;
