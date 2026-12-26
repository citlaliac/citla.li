import React, { useCallback, useEffect, useState } from 'react';
import { gymStore, setGymToken } from './gymApi';
import { GYM_REMEMBER_DAYS, isGymDemo } from './gymConfig';

const PASSCODE_LENGTH = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

/**
 * Passcode gate for /gym. A large number pad replaces the keyboard, like a
 * phone lock screen. The fourth digit submits automatically.
 *
 * @param {{ onSignedIn: () => void }} props
 */
function GymLoginPage({ onSignedIn }) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);

  const submit = useCallback(
    async (passcode) => {
      setBusy(true);
      setError('');
      try {
        const { token } = await gymStore.login(passcode, GYM_REMEMBER_DAYS);
        setGymToken(token);
        onSignedIn();
      } catch (err) {
        setError(err.message || 'Wrong passcode');
        setDigits('');
        setShake(true);
        setBusy(false);
      }
    },
    [onSignedIn]
  );

  const press = useCallback(
    (key) => {
      if (busy) return;
      if (key === 'del') {
        setDigits((prev) => prev.slice(0, -1));
        setError('');
        return;
      }
      if (!/^\d$/.test(key)) return;
      setDigits((prev) => (prev.length >= PASSCODE_LENGTH ? prev : prev + key));
    },
    [busy]
  );

  // Submit once the fourth digit lands, including a digit typed on a hardware keyboard.
  useEffect(() => {
    if (digits.length === PASSCODE_LENGTH && !busy) submit(digits);
  }, [digits, busy, submit]);

  // Hardware keyboard still works on desktop; the on-screen pad is the main control.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Backspace') press('del');
      else if (/^\d$/.test(e.key)) press(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  useEffect(() => {
    if (!shake) return undefined;
    const timer = setTimeout(() => setShake(false), 400);
    return () => clearTimeout(timer);
  }, [shake]);

  return (
    <div className="gym-login">
      <h1 className="gym-login-title">Gym</h1>
      <p className="gym-login-copy">Enter passcode</p>
      {isGymDemo && <p className="gym-demo-banner">Demo mode: data stays in this browser</p>}

      <div
        className={`gym-passcode-dots${shake ? ' gym-passcode-dots--shake' : ''}`}
        aria-label={`${digits.length} of ${PASSCODE_LENGTH} digits entered`}
      >
        {Array.from({ length: PASSCODE_LENGTH }, (_, i) => (
          <span key={i} className={`gym-passcode-dot${i < digits.length ? ' gym-passcode-dot--filled' : ''}`} />
        ))}
      </div>

      {error && (
        <p className="gym-error gym-passcode-error" role="alert">
          {error}
        </p>
      )}

      <div className="gym-pad" role="group" aria-label="Passcode keypad">
        {KEYS.map((key) =>
          key === '' ? (
            <span key="blank" className="gym-pad-spacer" />
          ) : (
            <button
              key={key}
              type="button"
              className={`gym-pad-key${key === 'del' ? ' gym-pad-key--del' : ''}`}
              onClick={() => press(key)}
              disabled={busy}
              aria-label={key === 'del' ? 'Delete' : key}
            >
              {key === 'del' ? '⌫' : key}
            </button>
          )
        )}
      </div>
    </div>
  );
}

export default GymLoginPage;
