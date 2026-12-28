import React, { useEffect, useRef } from 'react';

const TIME_UNITS = [
  { id: 'min', label: 'Minutes' },
  { id: 'sec', label: 'Seconds' },
];

/**
 * Same sheet as the weight/time entry modal. Picking Time on the add form
 * opens this so minutes or seconds is chosen before the exercise is saved.
 *
 * @param {{
 *   selectedUnit: '' | 'min' | 'sec',
 *   onPick: (unit: 'min' | 'sec') => void,
 *   onClose: () => void,
 * }} props
 */
function GymTimeUnitModal({ selectedUnit, onPick, onClose }) {
  const dialogRef = useRef(null);

  // Lock page scroll behind the sheet and close on Escape, matching GymValueModal.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="gym-modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="gym-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gym-time-unit-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="gym-time-unit-title" className="gym-modal-title">
          Time
        </h2>
        <p className="gym-modal-sub">Minutes or seconds?</p>

        <div className="gym-time-unit-choices" role="group" aria-label="Minutes or seconds">
          {TIME_UNITS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`gym-btn gym-time-unit-choice${
                selectedUnit === option.id ? ' gym-time-unit-choice--on' : ''
              }`}
              onClick={() => onPick(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="gym-modal-secondary">
          <button type="button" className="gym-btn gym-btn--ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default GymTimeUnitModal;
